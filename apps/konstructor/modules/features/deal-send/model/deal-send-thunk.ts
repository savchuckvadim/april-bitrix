import type { AppThunk, RootState } from '@/modules/app/model/store';
import { appActions } from '@/modules/app/model/AppSlice';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    ensureSaleKnown,
    rejectedSaleBlocker,
    selectIsSaleLoading,
    selectIsSaleUnknown,
} from '@/modules/entities/complect-variant';
import { readDeal } from '@/modules/entities/deal';
import { dealProductRowsBlocker } from '@/modules/entities/offer-document';
import { findMainRow } from '@/modules/entities/row-set';
import {
    SERVICE_PERIOD_TITLE,
    selectIsNextPeriodUnsaved,
    selectIsPeriodSwitching,
    selectIsRunningComplect,
    selectOpenPeriod,
    serviceOfferActions,
} from '@/modules/entities/service-offer';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import { saveSnapshot, selectSnapshotSaveError, snapshotActions } from '@/modules/entities/snapshot';
import { DealSendHelper } from '../lib/api/deal-send-helper';
import { tidyReason } from '../lib/deal-save-failure.util';
import type { DealSendResponse } from '../lib/build-deal-send.util';
import {
    contractTypeWarning,
    dealWriteError,
    dealWriteWarning,
    toDealSendWarnings,
    type DealSendWarning,
} from '../lib/deal-send-warnings.util';
import { waitForDealWrite, type DealWriteOutcome } from '../lib/deal-write-status.util';
import { lateVariantsBlocker } from '../lib/late-variants-blocker.util';
import { resolveRequestKey } from '../lib/request-key.util';
import { createNewDeal } from './create-new-deal';
import type { DealSendAccepted } from './deal-create.types';
import { dealSendActions } from './DealSendSlice';
import { dealSendProgress as progress } from './deal-send-progress';
import { dealSendRequestOf, dealWritePrintOf } from './deal-send-request';
import { isDealSaveNeeded, isDealWriteNeeded, isSameDealWrite, takeSavedBuild } from './saved-build';

const helper = new DealSendHelper();

/**
 * Сколько документ ждёт, пока бэк примет сохранение сделки. Дольше — документ
 * выдаётся, сохранение продолжается само: у запросов нет таймаута, зависший
 * ответ не должен держать документ.
 */
export const DOCUMENT_DEAL_SAVE_WAIT_MS = 8000;

/**
 * Сколько «Создать сделку и выставить счёт» ждёт, пока бэк примет создание
 * сделки. Дольше — счёт не выставляется с понятной причиной; создание идёт
 * дальше само, повтор с тем же ключом второй сделки не заведёт.
 */
export const INVOICE_DEAL_CREATE_WAIT_MS = 60000;

/**
 * Дожидается записи полей и строк: бэк ставит её в очередь и отдаёт operationId.
 * Нет operationId и нет отметки «не поставлено» — писать было нечего.
 */
const awaitWrite = async (response: DealSendResponse, onWriting: () => void): Promise<DealWriteOutcome> => {
    if (response.operationId) {
        onWriting();
        return waitForDealWrite(response.operationId, id => helper.status(id));
    }
    if (response.warnings?.includes('write_not_queued')) {
        return { kind: 'failed', reason: 'запись не поставлена в очередь' };
    }
    return { kind: 'written' };
};

/**
 * Причина сбоя для менеджера: текст бэка («сделка уже создаётся, повторите через
 * несколько секунд», «нет воронки») или русский запасной; английских текстов
 * библиотеки («Network Error», «Request failed with status code 409») не показываем.
 */
const sendErrorText = (error: unknown): string => requestErrorText(error, 'сделка не отправлена');

/**
 * Сбой записи, которую ждали уже после ответа бэка. За это время могли открыть
 * другой период отдела сервиса: «Пересохранить» записало бы в сделку его сборку,
 * поэтому причина называется с периодом, а повторить её нужно в нём самом.
 */
const confirmFailed =
    (state: RootState, action: ReturnType<typeof dealSendActions.failed | typeof dealSendActions.buildNotSaved>): AppThunk =>
    (dispatch, getState) => {
        const period = selectOpenPeriod(state);
        if (selectOpenPeriod(getState()) === period) {
            dispatch(action);
            return;
        }
        const text = `${SERVICE_PERIOD_TITLE[period]} сохранён не до конца. ${tidyReason(action.payload)}. Вернитесь в него и сохраните ещё раз`;
        dispatch(dealSendActions.leftPeriodFailed(text));
    };

/** Что известно, когда бэк принял отправку: из этого подтверждение собирает итог. */
interface AcceptedSend {
    /** Состояние на момент запроса: именно оно ушло в сделку */
    state: RootState;
    mainRow: NonNullable<ReturnType<typeof findMainRow>>;
    response: DealSendAccepted;
}

/**
 * Фаза «принята»: проверки и POST deal-send (бэк ставит запись в очередь),
 * созданная сделка — в приложение. Какие варианты продаются, ещё неизвестно —
 * отправка сама дожидается списка (ensureSaleKnown): обычную сделку его сбой не
 * задерживает. Сделки нет — её создаёт очередь бэка, а фаза ждёт её номер
 * (createNewDeal); у компании уже есть открытая — бэк откажет с её номером.
 * null — отправка не удалась, причина уже в слайсе.
 */
const acceptDealSend = (): AppThunk<Promise<AcceptedSend | null>> => async (dispatch, getState) => {
    const requestKey = resolveRequestKey(getState().app.dealId, getState().dealSend.requestKey);
    const isSaleAwaited = selectIsSaleUnknown(getState()) || selectIsSaleLoading(getState());
    const isListAwaited = isSaleAwaited && !getState().complectVariant.records.length;
    if (isSaleAwaited) {
        dispatch(dealSendActions.started({ requestKey }));
        await dispatch(ensureSaleKnown());
    }

    const state = getState();
    const { domain, dealId } = state.app;
    const mainRow = findMainRow(state.rowSet.general);
    if (!domain || !mainRow) {
        dispatch(dealSendActions.failed('Нечего отправлять: нет главной строки'));
        return null;
    }
    // варианты продаются вместе: участник, которого собрать нельзя, остановил бы
    // сделку с неполной суммой, поэтому запись ждёт, пока менеджер его поправит
    const variantsBlocker = dealProductRowsBlocker(state) ?? (isListAwaited ? lateVariantsBlocker(state) : null);
    if (variantsBlocker) {
        dispatch(dealSendActions.failed(variantsBlocker));
        return null;
    }

    dispatch(dealSendActions.started({ requestKey }));
    try {
        const request = dealSendRequestOf(state, mainRow, { dealId, requestKey });
        // элемент смарта пишется только в готовую сделку: без неё откажет сам бэк
        const isNewDeal = requestKey !== null && !request.target;
        const response: DealSendAccepted = isNewDeal
            ? await createNewDeal(helper, {
                  state,
                  request,
                  requestKey,
                  onSlow: () => dispatch(dealSendActions.creationSlowed()),
              })
            : await helper.send(request);
        if (response.created) {
            // слепок дальше пишется уже с новым dealId; ключ попытки отработал
            dispatch(appActions.setDealId(response.dealId));
            dispatch(dealSendActions.dealCreated());
        }
        if (response.smartId) dispatch(serviceOfferActions.setSmartId(response.smartId));
        return { state, mainRow, response };
    } catch (error) {
        dispatch(dealSendActions.failed(sendErrorText(error)));
        return null;
    }
};

/**
 * Фаза «подтверждена»: слепок сделки, опрос записи до итога, созданная сделка
 * из Битрикса, «сохранено» или причина сбоя. Документ её не ждёт: слепок он
 * пишет сам, порядок записей слепка держит snapshotWritesOf.
 */
const confirmDealSend =
    ({ state, mainRow, response }: AcceptedSend): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        try {
            // слепок сделки — после отправки: сделка уже есть, dealId известен. В новой
            // сделке уже лежит более поздняя сборка — свою поверх неё не кладём; отметка
            // нужна, чтобы вход, счёт и поставщик её слепка не ждали
            if (response.isSuperseded) dispatch(snapshotActions.adopted());
            const isSnapshotSaved = response.isSuperseded || (await dispatch(saveSnapshot()));
            const write = await awaitWrite(response, () => dispatch(dealSendActions.writing()));
            // созданную сделку читаем после записи полей: в ней уже лежит всё, что ушло.
            // Не прочиталась — приложение работает по одному dealId, как раньше.
            if (response.created) {
                const deal = await readDeal(response.dealId);
                if (deal) dispatch(appActions.setDeal(deal));
            }

            if (!isSnapshotSaved) {
                const reason = selectSnapshotSaveError(getState()) ?? 'ошибка сохранения';
                const text = `Сделка записана, предложение не сохранилось: ${reason}`;
                dispatch(confirmFailed(state, dealSendActions.buildNotSaved(text)));
                return false;
            }
            if (write.kind === 'failed') {
                const text = dealWriteError(write.reason, response.dealId, response.created);
                dispatch(confirmFailed(state, dealSendActions.failed(text)));
                return false;
            }
            // снимок на начало отправки: правки, сделанные за время записи, ещё не в сделке.
            // Запись не подтвердилась (опрос истёк, статуса нет, в сделке более позднее
            // сохранение) — следующий переход к документам её повторит
            dispatch(
                dealSendActions.saved(write.kind === 'written' ? takeSavedBuild(state, response.dealId) : null),
            );
            const contractWarning = contractTypeWarning(selectCatalog(state), mainRow);
            const writeWarning: DealSendWarning[] = write.kind === 'written' ? [] : [dealWriteWarning(write.kind)];
            dispatch(
                dealSendActions.done({
                    dealId: response.dealId,
                    created: response.created,
                    warnings: [
                        ...(contractWarning ? [contractWarning] : []),
                        ...toDealSendWarnings(response.skipped),
                        ...writeWarning,
                    ],
                    sent: write.kind === 'superseded' ? null : dealWritePrintOf(state, response.dealId),
                }),
            );
            return true;
        } catch (error) {
            dispatch(confirmFailed(state, dealSendActions.failed(sendErrorText(error))));
            return false;
        }
    };

/**
 * «Сохранить сделку» (легаси sendDeal) — единственное сохранение: поля и
 * товарные строки → бэк (создаёт сделку, если её нет; запись — очередью),
 * затем слепок v2 сделки со всеми наборами (+ открытый вариант — по
 * saveDone-слушателю). Незаписанные поля — предупреждением с адресом правки.
 * Когда варианты продаются вместе, в сделку идут строки всех участников;
 * участник, которого собрать нельзя, блокирует запись текстом ошибки отправки.
 *
 * Из компании без сделки отправка создаёт её: попытка идёт с requestKey (после
 * сбоя повтор берёт тот же ключ), созданная сделка читается из Битрикса и
 * кладётся в приложение — дальше оно работает как внутри этой сделки. Итог
 * записи полей ждём по operationId: «готово» означает, что поля легли в сделку.
 *
 * Две фазы: «принята» (ответ POST deal-send) и «подтверждена» (слепок, опрос,
 * итог). Вызывающий ждёт обе; «принята» отмечается в `progress` для шага
 * перед документом. Исключение наружу не летит: «Сохранить сделку» зовёт без catch.
 */
const performDealSend = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    let seq: number | null = null;
    let accepted: AcceptedSend | null = null;
    try {
        seq = progress.begin(dealWritePrintOf(getState()));
        accepted = await dispatch(acceptDealSend());
    } catch (error) {
        dispatch(dealSendActions.failed(sendErrorText(error)));
    } finally {
        // ответ POST (или сбой до него): документу ждать больше нечего
        if (seq !== null) progress.settle(seq);
    }
    return accepted ? dispatch(confirmDealSend(accepted)) : false;
};

/**
 * «Сохранить сделку»: отправка (см. performDealSend). Повторное нажатие, пока
 * идёт отправка, второй запрос не запускает. Если за время отправки менеджер
 * ещё раз попросил сохранить (`resaveQueued`, см. saveDealInBackground), сразу
 * после неё уходит следующая, уже по актуальному состоянию; если с начала
 * отправки ничего не поменялось, второго запроса нет. Следующая уходит после
 * подтверждения текущей, одной «принята» мало: бэк пишет сделку
 * параллельными воркерами и проверяет «последнее сохранение» только на старте
 * задания, поэтому два задания одной сделки, идущие одновременно, могут лечь
 * не по порядку. Пока переключается период отдела сервиса, сохранения нет:
 * сборка одного периода легла бы в запись другого.
 */
export const sendDeal = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    if (getState().dealSend.status === 'sending' || selectIsPeriodSwitching(getState())) return false;
    progress.loopStarted();
    try {
        let saved = await dispatch(performDealSend());
        while (getState().dealSend.resaveQueued) {
            dispatch(dealSendActions.resaveTaken());
            if (isDealSaveNeeded(getState())) saved = await dispatch(performDealSend());
        }
        return saved;
    } finally {
        progress.loopEnded();
    }
};

/**
 * Сохранение сделки в фоне («Далее: Документ», «Пересохранить»): вызывающий
 * не ждёт результата. Отправка уже идёт — встаёт в очередь за ней. Сбой
 * остаётся в `dealSend.failure` и висит объявлением на экранах документов.
 */
export const saveDealInBackground = (): AppThunk<void> => (dispatch, getState) => {
    if (selectIsPeriodSwitching(getState())) return;
    if (getState().dealSend.status === 'sending') {
        dispatch(dealSendActions.resaveQueued());
        return;
    }
    dispatch(sendDeal()).catch((error: unknown) => {
        dispatch(dealSendActions.failed(sendErrorText(error)));
    });
};

/**
 * На экране то же, что последняя отправка унесла в сделку. «Нет» — сборку правили,
 * пока она шла, или в сделке более позднее сохранение. Битрикс медлит с записью —
 * «да»: она закончится сама, а неподтверждённую повторит шаг перед документом.
 */
export const isSentBuildCurrent = (): AppThunk<boolean> => (_dispatch, getState) => {
    const state = getState();
    return isSameDealWrite(state, state.dealSend.sent);
};

/** Создание сделки ещё не закончилось: отправка идёт (до неё или после предела ожидания). */
export const DEAL_CREATE_PENDING_TEXT = 'Создание сделки ещё идёт, подождите: когда сделка появится, кнопка станет «Выставить счёт»';

/**
 * Итог создания сделки для счёта. Создана — её ID и подтверждение (слепок, опрос
 * записи, чтение сделки), которое идёт в фоне: по нему видно, что не записалось.
 * Не создана — причина; `isPending` — создание ещё идёт, сделки пока нет, и
 * подтверждение закончится, когда она появится.
 */
export type DealCreationOutcome = { confirmed: Promise<void> } & (
    | { ok: true; dealId: number }
    | { ok: false; error: string; isPending: boolean }
);

const NOTHING_TO_CONFIRM: Promise<void> = Promise.resolve();

/**
 * «Создать сделку и выставить счёт» (экспресс-счёт из компании без сделки):
 * сделку создаёт та же отправка, что у кнопки «Создать сделку» (sendDeal:
 * deal-send без dealId, requestKey, setDealId, dealCreated, затем слепок,
 * опрос записи и чтение сделки). Счёт ждёт только фазы «принята» — появления
 * dealId, не дольше INVOICE_DEAL_CREATE_WAIT_MS; подтверждение идёт дальше в
 * фоне. Сделка уже есть — ничего не создаёт. Отправка уже идёт — второй не
 * начинает и отвечает «ещё идёт» (через форму счёта сюда не попасть: блокер
 * держит кнопку, пока сделка сохраняется). После сбоя повтор берёт тот же ключ
 * попытки, и бэк второй сделки не заведёт.
 */
export const createDealForInvoice = (): AppThunk<Promise<DealCreationOutcome>> => async (dispatch, getState) => {
    const existing = getState().app.dealId;
    if (existing) return { ok: true, dealId: existing, confirmed: NOTHING_TO_CONFIRM };
    if (getState().dealSend.status === 'sending') {
        // чужая отправка сама покажет, чем кончилась
        return { ok: false, error: DEAL_CREATE_PENDING_TEXT, isPending: true, confirmed: NOTHING_TO_CONFIRM };
    }

    const target = progress.next;
    const confirmed = dispatch(sendDeal()).then(
        () => undefined,
        (error: unknown) => {
            dispatch(dealSendActions.failed(sendErrorText(error)));
        },
    );
    await progress.wait(target, INVOICE_DEAL_CREATE_WAIT_MS);
    const { app, dealSend } = getState();
    if (app.dealId) return { ok: true, dealId: app.dealId, confirmed };
    if (dealSend.status === 'sending') return { ok: false, error: DEAL_CREATE_PENDING_TEXT, isPending: true, confirmed };
    return { ok: false, error: dealSend.error ?? 'причина неизвестна', isPending: false, confirmed };
};

/**
 * Переход к документам («Далее: Документ», степпер, открытие варианта, заготовка
 * «Избранного»): сборка с подтверждённого сохранения менялась — сделка
 * сохраняется в фоне, не менялась — запросов нет. Первый переход за сессию
 * сохраняет всегда: что лежит в сделке, ещё неизвестно. Без сделки ничего не
 * делает: её создают только явные кнопки — «Создать сделку» и «Создать сделку
 * и выставить счёт» (createDealForInvoice). Действующий комплект отдела сервиса
 * (текущий период) переход не перезаписывает: его меняет только явное сохранение
 * или документ, который менеджер подтвердил для него (`isConfirmed`).
 * Открыт отклонённый вариант — сделку не трогает, его правки уходят только в слепок.
 */
export const saveDealIfChanged =
    ({ isConfirmed = false }: { isConfirmed?: boolean } = {}): AppThunk<void> =>
    (dispatch, getState) => {
        const state = getState();
        if (!state.app.dealId || !findMainRow(state.rowSet.general) || !isDealSaveNeeded(state)) return;
        if (!isConfirmed && selectIsRunningComplect(state)) return;
        if (rejectedSaleBlocker(state)) {
            // без элемента следующего периода слепок писать некуда
            if (!selectIsNextPeriodUnsaved(state)) void dispatch(saveSnapshot());
            return;
        }
        dispatch(saveDealInBackground());
    };

/** Следующий период создаётся дольше, чем его ждёт счёт. */
const NEXT_PERIOD_PENDING = 'он ещё сохраняется, повторите через несколько секунд';

/**
 * Счёт и документы следующего периода отдела сервиса ложатся в его элемент
 * смарта. Элемента ещё нет — его создаёт та же отправка, что у «Сохранить
 * сделку», документ ждёт только появления элемента. Прежний период ещё
 * подтверждается — своя отправка встаёт за ним в очередь. null — элемент есть,
 * иначе причина, почему его нет.
 */
export const ensureNextPeriodSaved = (): AppThunk<Promise<string | null>> => async (dispatch, getState) => {
    if (!selectIsNextPeriodUnsaved(getState())) return null;
    // период не переключить, пока бэк не ответил на отправку: идущий запрос — свой
    const isOwnRequest = progress.isRunning && getState().dealSend.phase === 'request';
    const target = isOwnRequest ? progress.current : progress.next;
    if (!isOwnRequest) dispatch(saveDealInBackground());
    await progress.wait(target, INVOICE_DEAL_CREATE_WAIT_MS);
    if (!selectIsNextPeriodUnsaved(getState())) return null;
    const { status, error } = getState().dealSend;
    return status === 'sending' ? NEXT_PERIOD_PENDING : (error ?? NEXT_PERIOD_PENDING);
};

/**
 * Шаг перед документом, после которого окно уходит в сделку (runDocumentToDeal:
 * КП в Word и PDF, договор, отчёт о поставке, «3 КП»). Правило узкое
 * (isDealWriteNeeded): сделка сохраняется, только если изменилось то, что
 * deal-send в неё пишет — строки и поля сделки; шаблон, стиль PDF, реквизит и
 * черновики документ пишет в слепок сам. Шаг ждёт только ответа POST
 * deal-send (запись в очереди бэка), не дольше DOCUMENT_DEAL_SAVE_WAIT_MS;
 * слепок и опрос записи идут в фоне: уход страницы очередь бэка не обрывает.
 * До POST отправка узнаёт, какие варианты продаются (ensureSaleKnown): это время
 * в предел не входит, иначе окно ушло бы в сделку раньше, чем ушёл запрос.
 *
 * Отправка уже идёт: пишет то же — ждём её ответа, повтора нет; пишет другое —
 * повтор встаёт в очередь (уходит после подтверждения идущей), ждём его.
 * Сбой документ не останавливает. Без сделки ничего не делает: создают её
 * только явные кнопки — «Создать сделку» и «Создать сделку и выставить счёт».
 * Ответ: понадобилось ли сохранение; чем оно кончилось, говорит selectIsDealNotSaved.
 */
export const saveDealBeforeDocument = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    try {
        const state = getState();
        if (!state.app.dealId || !findMainRow(state.rowSet.general)) return false;
        let target: number;
        if (progress.isRunning) {
            if (isSameDealWrite(state, progress.sendingBuild)) {
                target = progress.current;
            } else {
                dispatch(dealSendActions.resaveQueued());
                target = progress.next;
            }
        } else {
            if (!isDealWriteNeeded(state)) return false;
            target = progress.next;
            dispatch(saveDealInBackground());
        }
        // загрузка вариантов уже идёт в самой отправке: ждём ту же, второй нет
        await dispatch(ensureSaleKnown());
        await progress.wait(target, DOCUMENT_DEAL_SAVE_WAIT_MS);
    } catch (error) {
        // отправка в полёте сама покажет свой итог: чужим сбоем её объявление не перебиваем
        if (progress.isRunning) console.warn('deal-send: шаг перед документом не отработал', error);
        else dispatch(dealSendActions.failed(error instanceof Error ? error.message : 'сделка не сохранена'));
    }
    return true;
};

/**
 * Последняя отправка до сделки не дошла. Несохранённый слепок сборки сюда не
 * относится: поля и товары в сделке, а слепок пишет и сам документ.
 */
export const selectIsDealNotSaved = ({ dealSend }: RootState): boolean =>
    dealSend.status === 'error' && !dealSend.isBuildNotSaved;
