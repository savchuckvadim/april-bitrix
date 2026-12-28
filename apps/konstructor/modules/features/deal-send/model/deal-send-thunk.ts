import type { AppThunk, RootState } from '@/modules/app/model/store';
import { appActions } from '@/modules/app/model/AppSlice';
// поиск открытой сделки компании — тот же, что на входе из карточки компании
import { findOpenCompanyDeal } from '@/modules/app/lib/initialize/app-init/company-entry.util';
import { selectCatalog } from '@/modules/entities/catalog';
import { readDeal } from '@/modules/entities/deal';
import { dealProductRowsBlocker } from '@/modules/entities/offer-document';
import { getSalesFunnelScope } from '@/modules/entities/portal';
import { findMainRow } from '@/modules/entities/row-set';
import { serviceOfferActions } from '@/modules/entities/service-offer';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import { saveSnapshot, selectSnapshotSaveError } from '@/modules/entities/snapshot';
import { DealSendHelper } from '../lib/api/deal-send-helper';
import type { DealSendResponse } from '../lib/build-deal-send.util';
import { companyDealRefusal } from '../lib/company-deal-check.util';
import {
    contractTypeWarning,
    dealWriteError,
    dealWriteWarning,
    toDealSendWarnings,
    type DealSendWarning,
} from '../lib/deal-send-warnings.util';
import { waitForDealWrite, type DealWriteOutcome } from '../lib/deal-write-status.util';
import { resolveRequestKey } from '../lib/request-key.util';
import { createNewDeal } from './create-new-deal';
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

/** Что известно, когда бэк принял отправку: из этого подтверждение собирает итог. */
interface AcceptedSend {
    /** Состояние на начало отправки: именно оно ушло в сделку */
    state: RootState;
    mainRow: NonNullable<ReturnType<typeof findMainRow>>;
    response: DealSendResponse;
}

/**
 * Перед созданием сделки компании ещё раз ищем её открытую сделку: признак
 * «сделки нет» со входа мог устареть (вкладка открыта давно, сделку завели
 * рядом) или поиск на входе не прошёл. Один запрос crm.deal.list, только в
 * момент создания; воронка — из портала в сторе. Отказ — текст, null — создаём.
 * Без компании искать нечего: проверка не делается.
 */
const companyDealCheck = async (state: RootState, requestKey: string): Promise<string | null> => {
    const companyId = Number(state.app.bitrix.company?.ID) || 0;
    if (!companyId) return null;
    // портал ещё не загрузился — воронки нет, поиск скажет «неизвестно»
    const lookup = await findOpenCompanyDeal(companyId, getSalesFunnelScope(state.portal?.current ?? null));
    return companyDealRefusal(lookup, requestKey);
};

/**
 * Фаза «принята»: проверки и POST deal-send (бэк ставит запись в очередь),
 * созданная сделка — в приложение. Сделки нет — сначала проверка, что у компании
 * нет открытой (companyDealCheck): это защищает и «Создать сделку», и
 * экспресс-счёт; затем сделку создаёт очередь бэка, а фаза ждёт её номер
 * (createNewDeal). null — отправка не удалась, причина уже в слайсе.
 */
const acceptDealSend = (): AppThunk<Promise<AcceptedSend | null>> => async (dispatch, getState) => {
    const state = getState();
    const { domain, dealId } = state.app;
    const mainRow = findMainRow(state.rowSet.general);
    if (!domain || !mainRow) {
        dispatch(dealSendActions.failed('Нечего отправлять: нет главной строки'));
        return null;
    }
    // варианты продаются вместе: участник, которого собрать нельзя, остановил бы
    // сделку с неполной суммой, поэтому запись ждёт, пока менеджер его поправит
    const variantsBlocker = dealProductRowsBlocker(state);
    if (variantsBlocker) {
        dispatch(dealSendActions.failed(variantsBlocker));
        return null;
    }

    const requestKey = resolveRequestKey(dealId, state.dealSend.requestKey);
    dispatch(dealSendActions.started({ requestKey }));
    try {
        // статус уже «отправляется»: второе нажатие во время проверки ничего не начнёт
        const refusal = requestKey ? await companyDealCheck(state, requestKey) : null;
        if (refusal) {
            dispatch(dealSendActions.failed(refusal));
            return null;
        }
        const request = dealSendRequestOf(state, mainRow, { dealId, requestKey });
        // элемент смарта пишется только в готовую сделку: без неё откажет сам бэк
        const isNewDeal = requestKey !== null && !request.target;
        const response = isNewDeal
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
            // слепок сделки — после отправки: сделка уже есть, dealId известен
            const isSnapshotSaved = await dispatch(saveSnapshot());
            const write = await awaitWrite(response, () => dispatch(dealSendActions.writing()));
            // созданную сделку читаем после записи полей: в ней уже лежит всё, что ушло.
            // Не прочиталась — приложение работает по одному dealId, как раньше.
            if (response.created) {
                const deal = await readDeal(response.dealId);
                if (deal) dispatch(appActions.setDeal(deal));
            }

            if (!isSnapshotSaved) {
                const reason = selectSnapshotSaveError(getState()) ?? 'ошибка сохранения';
                dispatch(dealSendActions.buildNotSaved(`Сделка записана, предложение не сохранилось: ${reason}`));
                return false;
            }
            if (write.kind === 'failed') {
                dispatch(
                    dealSendActions.failed(dealWriteError(write.reason, response.dealId, response.created)),
                );
                return false;
            }
            // снимок на начало отправки: правки, сделанные за время записи, ещё не в сделке.
            // Запись не подтвердилась (опрос истёк, статуса нет) — следующий переход её повторит
            dispatch(
                dealSendActions.saved(write.kind === 'written' ? takeSavedBuild(state, response.dealId) : null),
            );
            const contractWarning = contractTypeWarning(selectCatalog(state), mainRow);
            const writeWarning: DealSendWarning[] =
                write.kind === 'pending' || write.kind === 'unknown' ? [dealWriteWarning(write.kind)] : [];
            dispatch(
                dealSendActions.done({
                    dealId: response.dealId,
                    created: response.created,
                    warnings: [
                        ...(contractWarning ? [contractWarning] : []),
                        ...toDealSendWarnings(response.skipped),
                        ...writeWarning,
                    ],
                }),
            );
            return true;
        } catch (error) {
            dispatch(dealSendActions.failed(sendErrorText(error)));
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
 * подтверждения текущей, а не после её «принята»: бэк пишет сделку
 * параллельными воркерами и проверяет «последнее сохранение» только на старте
 * задания, поэтому два задания одной сделки, идущие одновременно, могут лечь
 * не по порядку.
 */
export const sendDeal = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    if (getState().dealSend.status === 'sending') return false;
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
    if (getState().dealSend.status === 'sending') {
        dispatch(dealSendActions.resaveQueued());
        return;
    }
    dispatch(sendDeal()).catch((error: unknown) => {
        dispatch(dealSendActions.failed(sendErrorText(error)));
    });
};

/** Создание сделки ещё не закончилось: отправка идёт (до неё или после предела ожидания). */
export const DEAL_CREATE_PENDING_TEXT = 'Создание сделки ещё идёт, подождите: когда сделка появится, кнопка станет «Выставить счёт»';

/**
 * Итог создания сделки для счёта. Создана — её ID и подтверждение (слепок, опрос
 * записи, чтение сделки), которое идёт в фоне: по нему видно, что не записалось.
 * Не создана — причина; `isPending` — создание ещё идёт, сделки пока нет.
 */
export type DealCreationOutcome =
    | { ok: true; dealId: number; confirmed: Promise<void> }
    | { ok: false; error: string; isPending: boolean };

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
    if (getState().dealSend.status === 'sending') return { ok: false, error: DEAL_CREATE_PENDING_TEXT, isPending: true };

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
    if (dealSend.status === 'sending') return { ok: false, error: DEAL_CREATE_PENDING_TEXT, isPending: true };
    return { ok: false, error: dealSend.error ?? 'причина неизвестна', isPending: false };
};

/**
 * Переход к документам («Далее: Документ», степпер, открытие варианта, заготовка
 * «Избранного»): сборка с подтверждённого сохранения менялась — сделка
 * сохраняется в фоне, не менялась — запросов нет. Первый переход за сессию
 * сохраняет всегда: что лежит в сделке, ещё неизвестно. Без сделки ничего не
 * делает: её создают только явные кнопки — «Создать сделку» и «Создать сделку
 * и выставить счёт» (createDealForInvoice).
 */
export const saveDealIfChanged = (): AppThunk<void> => (dispatch, getState) => {
    const state = getState();
    if (!state.app.dealId || !findMainRow(state.rowSet.general) || !isDealSaveNeeded(state)) return;
    dispatch(saveDealInBackground());
};

/**
 * Шаг перед документом, после которого окно уходит в сделку (runDocumentToDeal:
 * КП в Word и PDF, договор, отчёт о поставке, «3 КП»). Правило узкое
 * (isDealWriteNeeded): сделка сохраняется, только если изменилось то, что
 * deal-send в неё пишет — строки и поля сделки; шаблон, стиль PDF, реквизит и
 * черновики документ пишет в слепок сам. Шаг ждёт только ответа POST
 * deal-send (запись в очереди бэка), не дольше DOCUMENT_DEAL_SAVE_WAIT_MS;
 * слепок и опрос записи идут в фоне: уход страницы очередь бэка не обрывает,
 * вне Битрикса сбой покажет DealSaveFailureNotice.
 *
 * Отправка уже идёт: пишет то же — ждём её ответа, повтора нет; пишет другое —
 * повтор встаёт в очередь (уходит после подтверждения идущей), ждём его.
 * Сбой документ не останавливает. Без сделки ничего не делает: создают её
 * только явные кнопки — «Создать сделку» и «Создать сделку и выставить счёт».
 */
export const saveDealBeforeDocument = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    try {
        const state = getState();
        if (!state.app.dealId || !findMainRow(state.rowSet.general)) return;
        let target: number;
        if (progress.isRunning) {
            if (isSameDealWrite(state, progress.sendingBuild)) {
                target = progress.current;
            } else {
                dispatch(dealSendActions.resaveQueued());
                target = progress.next;
            }
        } else {
            if (!isDealWriteNeeded(state)) return;
            target = progress.next;
            dispatch(saveDealInBackground());
        }
        await progress.wait(target, DOCUMENT_DEAL_SAVE_WAIT_MS);
    } catch (error) {
        // отправка в полёте сама покажет свой итог: чужим сбоем её объявление не перебиваем
        if (progress.isRunning) console.warn('deal-send: шаг перед документом не отработал', error);
        else dispatch(dealSendActions.failed(error instanceof Error ? error.message : 'сделка не сохранена'));
    }
};
