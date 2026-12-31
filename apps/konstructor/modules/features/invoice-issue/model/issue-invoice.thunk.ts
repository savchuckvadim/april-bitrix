import { appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    buildAutoVariantTitle,
    buildOfRecord,
    createComplectVariant,
    ensureFirstVariant,
    fetchComplectVariants,
    syncOpenComplectVariant,
    waitComplectVariantsLoading,
} from '@/modules/entities/complect-variant';
import { selectClientType } from '@/modules/entities/deal';
import {
    generateDealInvoice,
    type InvoiceFileFormat,
    type InvoiceGenerateRequest,
    type InvoiceGenerateResponse,
} from '@/modules/entities/deal-invoice';
import type { OfferManager } from '@/modules/entities/document-payload';
import {
    adoptIssuedInvoiceNumber,
    ensureDocumentManager,
    offerDocumentActions,
    providerChangedError,
    resolveRecipientDefaults,
    saveIssuedInvoiceDate,
    saveOfferInvoiceField,
    selectDealInvoiceDate,
    selectDealInvoiceNumber,
    selectOfferSalesFlowFields,
    toOfferClientType,
} from '@/modules/entities/offer-document';
import { selectIsNextPeriodUnsaved, selectOpenPeriod, type ServicePeriodMode } from '@/modules/entities/service-offer';
import { saveSnapshot, selectSnapshotSaveError, type SaveDonePayload } from '@/modules/entities/snapshot';
// прямой путь, мимо барреля: селектор читают блокеры и слушатели оболочки
import { selectCurrentRequisiteInn } from '@/modules/entities/client-inn/model/selectors';
import { createDealForInvoice, ensureNextPeriodSaved, saveDealIfChanged } from '@/modules/features/deal-send';
import { buildInvoiceGenerateRequest } from '../lib/build-invoice-request.util';
import { createdDealInvoiceError, dealNotCreatedError } from '../lib/created-deal-error.util';
import { notifyCreatedDeal } from '../lib/notify-issued';
import { invoiceIssueErrorText } from '../lib/invoice-issue-error.util';
import { isCurrentVariantPlan, type InvoiceIssuePlan } from '../lib/invoice-issue-plan.util';
import { invoiceRecipient } from '../lib/invoice-recipient.util';
import type { SetsChoice } from '../lib/invoice-sets-choice.util';
import { isNumberWrittenByServer } from '../lib/issued-number-write.util';
import { keepRetry, retryStillApplies, type IssueRetry } from '../lib/issue-retry.util';
import { liveDiffersFromRecord } from '../lib/match-open-variant.util';
import { isRetryableFailure, pickOperationSlot, requestFingerprint } from '../lib/operation-id.util';
import {
    selectHasVariantSmart,
    selectInvoiceIssueBlocker,
    selectInvoiceOpenVariantId,
} from './invoice-issue.selectors';

export interface IssueInvoiceParams {
    /** План с рендера: после записи сборки он и так верный */
    plan: InvoiceIssuePlan;
    /** Вариант счёта при плане current (открытый или совпавший с живой сборкой) */
    targetVariantSmartId: number | null;
    choice: SetsChoice;
    format: InvoiceFileFormat;
    withStamps: boolean;
    /** Пустой номер сервер берёт у нумератора поставщика */
    invoiceNumber: string;
    /** Срок оплаты из поля формы (`ГГГГ-ММ-ДД`); пусто — без срока */
    invoiceDate: string;
    /** Счета, которые аннулируются вместе с выдачей нового */
    cancelInvoiceIds: readonly string[];
    /** Прошлая неудачная отправка: живёт, пока отпечаток тела прежний */
    retry: IssueRetry | null;
    makeOperationId: () => string;
    /**
     * Правки формы стали частью сделки: записан слепок (first, update-current),
     * заведён новый вариант или сохранён следующий период отдела сервиса.
     * Откатывать их нельзя, базовая сборка формы — нынешняя.
     */
    onBuildCommitted: () => void;
}

export type IssueInvoiceOutcome =
    /** `isNumberSaved` — номер счёта дошёл до сделки: пишется в фоне, счёт его не ждёт */
    | { ok: true; response: InvoiceGenerateResponse; isNumberSaved: Promise<boolean> }
    | { ok: false; error: string; retry: IssueRetry | null };

/** Что берётся у отправки: на повторе всё из `IssueRetry`, на новом нажатии с рендера. */
interface Frozen {
    plan: InvoiceIssuePlan;
    variantSmartId: number | null;
    invoiceDate: string;
    invoiceNumber: string;
    /** Подписант по правилу documentSignerOf; на новом нажатии — после ожидания ответственного */
    manager: OfferManager;
}

/** Запрос из состояния: сборка живая, остальное задано отправкой. */
const requestOf = (
    state: RootState,
    params: IssueInvoiceParams,
    frozen: Frozen,
    operationId: string,
): InvoiceGenerateRequest | null => {
    const { app, rowSet, offerDocument } = state;
    const provider = state.documentProvider.current;
    if (!app.dealId || !provider) return null;
    const portal = state.portal.current;
    const defaults = resolveRecipientDefaults({
        deal: app.bitrix.deal,
        company: app.bitrix.company,
        dealFields: portal?.bitrixDeal?.bitrixfields ?? null,
        companyFields: portal?.company?.bitrixfields ?? null,
    });
    return buildInvoiceGenerateRequest({
        domain: app.domain,
        dealId: app.dealId,
        companyId: Number(app.bitrix.company?.ID) || 0,
        requesterUserId: String(app.bitrix.user?.ID ?? ''),
        providerId: Number(provider.id) || 0,
        clientType: toOfferClientType(selectClientType(state)),
        catalog: selectCatalog(state),
        general: rowSet.general,
        alternative: rowSet.alternative,
        choice: params.choice,
        recipient: invoiceRecipient({
            stored: offerDocument.initialized ? offerDocument.recipient : null,
            defaults,
            requisiteInn: selectCurrentRequisiteInn(state),
        }),
        manager: frozen.manager,
        format: params.format,
        withStamps: params.withStamps,
        invoiceNumber: frozen.invoiceNumber,
        invoiceDate: frozen.invoiceDate,
        variantSmartId: frozen.variantSmartId,
        flowFields: selectOfferSalesFlowFields(state),
        cancelInvoiceIds: params.cancelInvoiceIds,
        operationId,
    });
};

/** Слепок сохранён: результат по факту ответа, причину показываем менеджеру. */
const saveBuild =
    (options: SaveDonePayload = {}): AppThunk<Promise<string | null>> =>
    async (dispatch, getState) => {
        if (await dispatch(saveSnapshot(options))) return null;
        const reason = selectSnapshotSaveError(getState()) ?? 'причина неизвестна';
        return `Сборка не сохранена: ${reason}. Счёт не выставлен`;
    };

/**
 * Счёт экспресс-счёта выдан: экспресс закончен, следующая форма работает со
 * сборкой как обычно. Записанного слепка для этого мало: пока счёт не выдан,
 * повтор после отказа остаётся планом first (слепок, вариант, товары сделки).
 */
const endExpressInvoice = (): AppThunk => (dispatch, getState) => {
    if (getState().app.expressInvoice) dispatch(appActions.expressInvoiceEnded());
};

/**
 * Список вариантов только что созданной сделки (экспресс-счёт из компании): без
 * сделки он не читается, а первый вариант заводится только по загруженному
 * списку. Не читался — загружаем; уже грузится (слушатель после чтения сделки) —
 * ждём ту же загрузку; загружен — ничего.
 */
const loadVariantsOfNewDeal = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    if (!selectHasVariantSmart(state)) return;
    if (state.complectVariant.status === 'idle') await dispatch(fetchComplectVariants());
    else if (state.complectVariant.status === 'loading') await waitComplectVariantsLoading();
};

const variantFailure = (state: RootState, prefix: string): string => {
    const reason = state.complectVariant.error ?? 'причина неизвестна';
    return `${prefix}: ${reason}`;
};

/** Слепок записан, вариант отстал: следующее нажатие допишет вариант и выставит счёт. */
export const VARIANT_BEHIND_TAIL = 'Правки сохранены в сделке, счёт не выставлен: «Выставить счёт» допишет вариант и выставит счёт';

/**
 * Подготовка сборки к счёту по плану. first: слепок сделки и первый вариант
 * (счёт без варианта на портале со смартом не выставляется); вариант уже открыт
 * (повтор экспресс-счёта после отказа) — слепок и вариант пишутся и ждутся до
 * запроса, как при current: вариант не записан — счёт не выставлен. new-variant: правки
 * формы становятся новым вариантом тем же действием, что «Создать копию
 * варианта»; прежний вариант не трогается. current: если сборка в памяти разошлась
 * с записью открытого варианта, слепок и вариант пишутся и ждутся до запроса.
 * update-current («Изменить текущий вариант»): правки формы становятся сборкой
 * открытого варианта — слепок и запись варианта всегда пишутся и ждутся до
 * запроса. Слепок записан — базовая сборка формы сразу нынешняя (commit), как у
 * first: слепок сделки на сервере уже правленый, и уход ничего не откатывает.
 * Вариант не записан — счёт не выставлен; запись варианта догонит следующее
 * нажатие (план current видит, что вариант отстал от сборки).
 * Возвращает текст отказа либо null.
 */
const prepareBuild =
    (plan: InvoiceIssuePlan, params: IssueInvoiceParams): AppThunk<Promise<string | null>> =>
    async (dispatch, getState) => {
        if (plan === 'first') {
            const hasOpenVariant = selectInvoiceOpenVariantId(getState()) !== null;
            // открытый вариант пишется здесь и ждётся: слушатель слепка его пропускает
            const saveError = await dispatch(saveBuild(hasOpenVariant ? { variantsWrittenByCaller: true } : {}));
            if (saveError) return saveError;
            params.onBuildCommitted();
            if (hasOpenVariant) {
                return (await dispatch(syncOpenComplectVariant()))
                    ? null
                    : variantFailure(getState(), 'Вариант не записан, счёт не выставлен');
            }
            await dispatch(loadVariantsOfNewDeal());
            await dispatch(ensureFirstVariant());
            const state = getState();
            if (selectHasVariantSmart(state) && state.complectVariant.openVariantSmartId === null) {
                return variantFailure(state, 'Вариант не создан, счёт не выставлен');
            }
            return null;
        }
        if (plan === 'new-variant') {
            const before = getState().complectVariant.openVariantSmartId;
            await dispatch(createComplectVariant(buildAutoVariantTitle(getState())));
            const state = getState();
            const after = state.complectVariant.openVariantSmartId;
            if (after === null || after === before) {
                return variantFailure(state, 'Вариант не создан, счёт не выставлен');
            }
            params.onBuildCommitted();
            return null;
        }
        if (plan === 'update-current') {
            if (getState().complectVariant.openVariantSmartId === null) {
                return 'Вариант закрыт, менять нечего: счёт не выставлен';
            }
            // одна запись варианта: слушатель слепка её пропускает, вариант пишется здесь и ждётся
            const saveError = await dispatch(saveBuild({ variantsWrittenByCaller: true }));
            if (saveError) return saveError;
            // слепок сделки уже правленый: память и форма с ним заодно, откат при уходе его бы разошёл
            params.onBuildCommitted();
            if (!(await dispatch(syncOpenComplectVariant()))) {
                return `${variantFailure(getState(), 'Вариант не записан')}. ${VARIANT_BEHIND_TAIL}`;
            }
            return null;
        }
        const state = getState();
        const openVariantSmartId = selectInvoiceOpenVariantId(state);
        const record =
            openVariantSmartId === null
                ? undefined
                : state.complectVariant.records.find(item => item.variantSmartId === openVariantSmartId);
        const { general, alternative, context } = state.rowSet;
        const live = { regionCode: context.regionCode, general, alternative };
        if (record && liveDiffersFromRecord(buildOfRecord(record), live)) {
            // одна запись варианта: слушатель слепка её пропускает, вариант пишется здесь и ждётся
            const saveError = await dispatch(saveBuild({ variantsWrittenByCaller: true }));
            if (saveError) return saveError;
            if (!(await dispatch(syncOpenComplectVariant()))) {
                return variantFailure(getState(), 'Вариант не записан, счёт не выставлен');
            }
        }
        return null;
    };

/** Пока счёт готовился, открыли другой период отдела сервиса. */
const PERIOD_CHANGED = 'Пока готовился счёт, открыли другой период. Выставьте счёт ещё раз.';

/** Чем отправка была на своём старте: пока счёт выдавался, менеджер мог сменить и поставщика, и период. */
interface IssuedWith {
    sentNumber: string;
    /** Срок оплаты из формы; пусто — без срока */
    invoiceDate: string;
    providerId: string | null;
    /** Период отдела сервиса, для которого выдан счёт */
    period: ServicePeriodMode;
}

/**
 * Номер выданного счёта: `lastIssuedInvoiceNumber` для следующей формы этой
 * сессии, поле экрана КП и поле сделки (adoptIssuedInvoiceNumber). На экране
 * КП номер меняется, только пока там номер сделки или пусто: введённое
 * менеджером остаётся. Номер помечается поставщиком, на которого выдан счёт
 * (тем, что был при отправке): сменили поставщика, пока счёт выдавался, —
 * номер новому не подставится. Номер счёта следующего периода сервер в сделку
 * не пишет (там номер действующего): его место, элемент смарта, пишется отсюда.
 * Открыли другой период — его экраны этот номер не видят. Отдаёт, дошёл ли
 * номер до сделки.
 */
const rememberIssuedNumber =
    (response: InvoiceGenerateResponse, { sentNumber, providerId, period }: IssuedWith): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const value = response.invoiceNumber?.trim();
        if (!value) return true;
        const state = getState();
        if (selectOpenPeriod(state) === period) {
            const { initialized, invoice } = state.offerDocument;
            const shown = invoice.invoiceNumber.trim();
            if (initialized && (!shown || shown === selectDealInvoiceNumber(state).trim())) {
                dispatch(offerDocumentActions.setInvoiceNumber({ number: value, providerId }));
            }
            dispatch(offerDocumentActions.setLastIssuedInvoiceNumber({ number: value, providerId }));
        }
        const isWrittenByServer = period === 'deal' && isNumberWrittenByServer(response, sentNumber);
        return dispatch(adoptIssuedInvoiceNumber({ number: value, providerId, isWrittenByServer, period }));
    };

/**
 * Срок оплаты выданного счёта: на экран КП и в поле сделки (следующего периода —
 * в его смарт), как с окна «Счёт» экрана КП. Пустой срок сделку не трогает.
 */
const rememberPayDate =
    ({ invoiceDate, period }: IssuedWith): AppThunk =>
    (dispatch, getState) => {
        if (!invoiceDate) return;
        if (selectOpenPeriod(getState()) !== period) {
            void dispatch(saveIssuedInvoiceDate({ invoiceDate, period }));
            return;
        }
        dispatch(offerDocumentActions.setInvoiceDate(invoiceDate));
        if (invoiceDate !== selectDealInvoiceDate(getState())) void dispatch(saveOfferInvoiceField('invoiceDate'));
    };

/**
 * «Выставить счёт»: блокер → подписант (ответственный сделки; пока он
 * читается, счёт ждёт) → [экспресс-счёт из компании без сделки: создание
 * сделки — createDealForInvoice, ждём dealId; не создалась — счёт не уходит]
 * → подготовка сборки (план first: слепок, список и первый вариант) → запрос с ключом нажатия → после
 * выдачи товары сделки пишутся в фоне, если сборка менялась (saveDealIfChanged:
 * сделку не создаёт, счёт не ждёт). Результат по факту ответа сервера.
 * Поставщика сменили, пока счёт готовился, — отказ: номер в форме взят для
 * прежнего. Повтор после обрыва идёт той же отправкой (план,
 * вариант, дата, номер, менеджер и ключ прежние), пока тело запроса не
 * изменилось; изменилось — это новая отправка с новым ключом и планом с
 * рендера.
 */
const performIssue =
    (params: IssueInvoiceParams): AppThunk<Promise<IssueInvoiceOutcome>> =>
    async (dispatch, getState) => {
        const blocker = selectInvoiceIssueBlocker(getState(), params.choice);
        if (blocker) {
            return { ok: false, error: blocker, retry: params.retry && keepRetry(params.retry) };
        }

        const providerId = getState().documentProvider.current?.id ?? null;
        const isProviderChanged = (): boolean => (getState().documentProvider.current?.id ?? null) !== providerId;
        const period = selectOpenPeriod(getState());

        const typed = { invoiceNumber: params.invoiceNumber, invoiceDate: params.invoiceDate };
        let retry = params.retry;
        if (retry) {
            // тело по данным повтора: изменилась сборка или параметры — повтор отбрасывается
            // номер и срок берутся из полей формы: изменил их менеджер — это уже другая отправка
            const probe = requestOf(getState(), params, { ...retry, ...typed }, '');
            if (!probe || !retryStillApplies(retry, requestFingerprint(probe))) retry = null;
        }

        const frozen: Frozen = retry ? { ...retry, ...typed } : {
            plan: params.plan,
            variantSmartId: isCurrentVariantPlan(params.plan) ? params.targetVariantSmartId : null,
            ...typed,
            manager: await dispatch(ensureDocumentManager()),
        };
        let prepared = retry?.variantCreated ?? false;
        // сделку создала эта же отправка: отказ дальше говорит, что сделка есть, а счёта нет
        let isDealCreatedNow = false;
        const fail = (error: string, fingerprint: string, slot: IssueRetry['slot'] = null): IssueInvoiceOutcome => ({
            ok: false,
            error: isDealCreatedNow ? createdDealInvoiceError(error) : error,
            retry: keepRetry({
                ...frozen,
                variantCreated: prepared,
                fingerprint,
                slot,
            }),
        });

        if (getState().app.dealId === null) {
            // блокер пропускает без сделки только экспресс-счёт из компании: сделку создаёт эта кнопка.
            // Подписант снят выше, пока сделки нет: это сам менеджер, он же ответственный новой сделки
            const created = await dispatch(createDealForInvoice());
            // запись в новую сделку заканчивается в фоне: незаписанное менеджер увидит тостом,
            // в том числе когда сделка появилась позже, чем её ждала форма
            void created.confirmed.then(() => {
                if (getState().app.dealId !== null) notifyCreatedDeal(getState().dealSend);
            });
            if (!created.ok) {
                // создание ещё идёт — так и сказано; не создалась — с причиной
                return { ok: false, error: created.isPending ? created.error : dealNotCreatedError(created.error), retry: null };
            }
            isDealCreatedNow = true;
        }
        const isPeriodCreated = selectIsNextPeriodUnsaved(getState());
        const periodError = await dispatch(ensureNextPeriodSaved());
        if (periodError) return fail(`Счёт не выставлен. Следующий период не сохранён: ${periodError}`, '');
        // период сохранён вместе с правками формы: откатывать их при уходе нельзя
        if (isPeriodCreated) params.onBuildCommitted();

        if (!retry) {
            // сменили до подготовки: вариант ещё не заводим
            if (isProviderChanged()) return fail(providerChangedError('счёт'), '');
            const prepareError = await dispatch(prepareBuild(frozen.plan, params));
            if (prepareError) return fail(prepareError, '');
            prepared = frozen.plan !== 'current';
            if (frozen.plan !== 'current') frozen.variantSmartId = selectInvoiceOpenVariantId(getState());
            if (isProviderChanged()) return fail(providerChangedError('счёт'), '');
        }
        // счёт собрался бы по сборке другого периода
        if (selectOpenPeriod(getState()) !== period) return fail(PERIOD_CHANGED, '');

        const state = getState();
        let request: InvoiceGenerateRequest;
        let fingerprint: string;
        let slot: ReturnType<typeof pickOperationSlot>;
        try {
            const draft = requestOf(state, params, frozen, '');
            if (!draft) return fail('Нечего выставлять: у главной строки нет договора или поставки', '');
            fingerprint = requestFingerprint(draft);
            slot = pickOperationSlot(retry?.slot ?? null, fingerprint, params.makeOperationId);
            request = { ...draft, operationId: slot.id };
        } catch (error) {
            const reason = error instanceof Error ? error.message : 'причина неизвестна';
            return fail(`Не удалось собрать счёт: ${reason}`, '');
        }

        let response: InvoiceGenerateResponse;
        try {
            response = await generateDealInvoice(request);
        } catch (error) {
            return fail(invoiceIssueErrorText(error), fingerprint, isRetryableFailure(error) ? slot : null);
        }
        // счёт выдан: дальнейшие сбои записи отказом не считаются, иначе менеджер выставит второй
        // поставщик тот, на которого ушёл запрос: пока он был в пути, менеджер мог выбрать другого
        dispatch(endExpressInvoice());
        const issuedWith = { sentNumber: frozen.invoiceNumber, invoiceDate: frozen.invoiceDate, providerId, period };
        const isNumberSaved = dispatch(rememberIssuedNumber(response, issuedWith));
        dispatch(rememberPayDate(issuedWith));
        // товары сделки — в фоне, как по «Далее» на «Ценах»: окно не уходит, счёт сохранения не ждёт.
        // Открыли другой период — на экране его сборка, к счёту она не относится
        if (selectOpenPeriod(getState()) === period) dispatch(saveDealIfChanged({ isConfirmed: true }));
        return { ok: true, response, isNumberSaved };
    };

/** «Выставить счёт» (см. performIssue); до ответа период отдела сервиса не переключается. */
export const issueInvoice =
    (params: IssueInvoiceParams): AppThunk<Promise<IssueInvoiceOutcome>> =>
    async dispatch => {
        dispatch(appActions.invoiceIssueStarted());
        try {
            return await dispatch(performIssue(params));
        } finally {
            dispatch(appActions.invoiceIssueEnded());
        }
    };
