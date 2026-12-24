import { findUfKey } from '@workspace/pbx';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk } from '@/modules/app/model/store';
import { DEAL_FIELD_NOT_FOUND, updateDealField } from '../../deal';
// прямым путём: баррель слепка тянет его thunk'и
import { snapshotActions } from '../../snapshot/model/SnapshotSlice';
import type { OfferInvoice } from '../../document-payload/model/dto';
// прямым путём: баррель поставщика тянет его thunk'и, здесь нужна одна очередь
import { createLatestWriteQueue } from '../../provider/lib/latest-write-queue.util';
import { InvoiceCounterHelper } from '../lib/api/invoice-counter-helper';
import { INVOICE_DEAL_FIELD_CODE, toInvoiceDealValue, type InvoiceDealField } from '../lib/invoice-deal-field.util';
import { providerRqId } from '../lib/invoice-number.util';
import { isNumberOfProvider } from '../lib/invoice-number-owner.util';
import { isInvoiceRequested } from '../lib/invoice-request.util';
import { selectDealInvoiceNumber, selectOfferInvoice, selectOfferRequestInvoice } from '../lib/select-invoice';
import { offerDocumentActions } from './OfferDocumentSlice';

const counter = new InvoiceCounterHelper();

const enqueueNumberWrite = createLatestWriteQueue();

const SAVE_ERROR: Record<InvoiceDealField, string> = {
    invoiceDate: 'Срок оплаты не записался в сделку. Формированию это не мешает.',
    invoiceNumber: 'Номер счёта не записался в сделку. Формированию это не мешает.',
};
const ISSUED_SAVE_ERROR = 'Счёт выдан, но его номер не записался в сделку.';
const NUMBER_ERROR = 'Не удалось получить номер счёта у нумератора. Повторите или введите номер вручную.';
const NO_RQ_ERROR = 'У поставщика нет реквизитов для нумерации счетов. Введите номер счёта вручную.';

/**
 * Что нумератор хранит для счёта выбранного поставщика (peek, счётчик не
 * растёт): подпись под пустым номером. Зовётся при входе на экран КП (`force`)
 * и слушателем при смене поставщика: тот же набор реквизитов повторно не
 * спрашивается. Поставщик ещё не загружен — ждём его: слушатель повторит
 * вызов, когда он появится. Сбой peek подпись не ломает: показывается общая.
 */
export const peekInvoiceNumber =
    ({ force = false }: { force?: boolean } = {}): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const rqId = providerRqId(getState().documentProvider.current);
        const { invoicePeek } = getState().offerDocument;
        if (!force && invoicePeek.status !== 'idle' && invoicePeek.rqId === rqId) return;

        dispatch(offerDocumentActions.invoicePeekStarted(rqId));
        if (!rqId) return;
        try {
            const value = await counter.peek(rqId);
            dispatch(offerDocumentActions.invoicePeekLoaded({ rqId, value }));
        } catch (error) {
            console.warn('offer-document: значение нумератора счёта не получено', error);
            dispatch(offerDocumentActions.invoicePeekFailed(rqId));
        }
    };

/**
 * Номер счёта → поле сделки. Записи идут по одной, из ждущих уходит последняя:
 * в сделке остаётся номер, который ввели или выдали последним. `skipped` —
 * запись уступила более поздней или поля нет на портале.
 */
const writeDealInvoiceNumber =
    (dealId: number, value: string): AppThunk<Promise<'saved' | 'failed' | 'skipped'>> =>
    async dispatch => {
        const write = await enqueueNumberWrite(() =>
            dispatch(updateDealField({ dealId, value, fieldCode: INVOICE_DEAL_FIELD_CODE.invoiceNumber })),
        );
        if (!write.ran) return 'skipped';
        const isRejected = updateDealField.rejected.match(write.value);
        if (isRejected && write.value.payload === DEAL_FIELD_NOT_FOUND) return 'skipped';
        if (isRejected) console.warn('offer-document: номер счёта не записан в сделку', write.value.payload);
        if (!write.isLatest) return 'skipped';
        return isRejected ? 'failed' : 'saved';
    };

const saveOfferNumber =
    (dealId: number): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { invoiceNumberProviderId, isInvoiceNumberUnsaved } = state.offerDocument;
        const providerId = state.documentProvider.current?.id ?? null;
        if (!isInvoiceNumberUnsaved || !isNumberOfProvider(invoiceNumberProviderId, providerId)) return;

        const value = toInvoiceDealValue(selectOfferInvoice(state).invoiceNumber);
        const written = await dispatch(writeDealInvoiceNumber(dealId, value));
        if (written === 'failed') {
            const error = SAVE_ERROR.invoiceNumber;
            dispatch(offerDocumentActions.setInvoiceSaveError({ field: 'invoiceNumber', error }));
        }
        if (written !== 'saved') return;
        dispatch(offerDocumentActions.invoiceNumberSaved(value));
        if (value && providerId) dispatch(snapshotActions.invoiceNumberOwned({ number: value, providerId }));
    };

const saveOfferDate =
    (dealId: number): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const value = toInvoiceDealValue(selectOfferInvoice(getState()).invoiceDate);
        const fieldCode = INVOICE_DEAL_FIELD_CODE.invoiceDate;
        const result = await dispatch(updateDealField({ dealId, value, fieldCode }));
        const isRejected = updateDealField.rejected.match(result);
        if (isRejected && result.payload === DEAL_FIELD_NOT_FOUND) return;
        if (isRejected) console.warn('offer-document: срок оплаты не записан в сделку', result.payload);
        const error = isRejected ? SAVE_ERROR.invoiceDate : null;
        dispatch(offerDocumentActions.setInvoiceSaveError({ field: 'invoiceDate', error }));
    };

/**
 * Дата или номер счёта из состояния → поле сделки (так же, как экран договора
 * пишет `first_pay_date`). Поля нет на портале — молча пропускаем; другая
 * ошибка — ненавязчивая подсказка на экране. Формирование не блокирует ни то,
 * ни другое. Номер другого поставщика (скрыт на экране) не пишется: поле
 * сделки с ним не стирается. Номер, который не правили, тоже не пишется, и чей
 * он, не решается: в сделке уже мог появиться новый, выданный в другой вкладке.
 * Правка пишется, даже если вернула номер сделки: прежняя запись могла дойти до
 * Битрикса без ответа. Записанный номер помечается текущим поставщиком.
 */
export const saveOfferInvoiceField =
    (field: InvoiceDealField): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const { dealId } = getState().app;
        if (dealId) await dispatch(field === 'invoiceNumber' ? saveOfferNumber(dealId) : saveOfferDate(dealId));
    };

/** Собранный запрос документа, для которого берётся номер счёта. */
export interface NumberedDocument {
    /** Поставщик, на которого собран запрос */
    providerId: number;
    /** Как назвать документ в сообщении: «пока готовился …» */
    title: string;
}

/** Отказ: документ вышел бы на прежнего поставщика. */
export const providerChangedError = (title: string): string =>
    `Поставщика сменили, пока готовился ${title}. Сформируйте ещё раз.`;

/** Счёт для запроса и причина, по которой формировать нельзя (номер не получен, поставщика сменили). */
export interface InvoiceTaken {
    invoice: OfferInvoice;
    error: string | null;
}

/**
 * Перед формированием КП (Word и PDF): счёт просят, номер пуст — берём
 * следующий у нумератора (`next`), кладём в состояние и пишем в поле сделки
 * `invoice_number` (запись best-effort). Номер уже есть или счёт не просят —
 * `next` не зовётся и счётчик не растёт; номер, который до сделки ещё не дошёл,
 * дописывается в неё. Возвращает счёт для запроса; не
 * удалось получить номер — `error`, формирование прерывается: документ без
 * номера счёта бэк напечатал бы с пустым местом. Прерывает его и смена
 * поставщика после сборки запроса: документ вышел бы на прежнего, а номер — от
 * нумератора нового. Сменили, пока отвечал нумератор, — номер остаётся за прежним.
 */
export const takeInvoiceNumber = (document: NumberedDocument): AppThunk<Promise<InvoiceTaken>> => async (dispatch, getState) => {
    const isProviderChanged = (): boolean =>
        (Number(getState().documentProvider.current?.id) || 0) !== document.providerId;
    const state = getState();
    const invoice = selectOfferRequestInvoice(state);
    if (isProviderChanged()) return { invoice, error: providerChangedError(document.title) };
    if (!isInvoiceRequested(invoice)) return { invoice, error: null };
    if (invoice.invoiceNumber) {
        void dispatch(saveOfferInvoiceField('invoiceNumber'));
        return { invoice, error: null };
    }

    const rqId = providerRqId(state.documentProvider.current);
    if (!rqId) return { invoice, error: NO_RQ_ERROR };

    let number: string;
    try {
        number = (await counter.next(rqId)).trim();
    } catch (error) {
        console.warn('offer-document: номер счёта не получен', error);
        return { invoice, error: NUMBER_ERROR };
    }
    if (!number) return { invoice, error: NUMBER_ERROR };

    dispatch(offerDocumentActions.setInvoiceNumber({ number, providerId: state.documentProvider.current?.id ?? null }));
    await dispatch(saveOfferInvoiceField('invoiceNumber'));
    // счётчик сдвинулся: подпись под полем, если его очистят, должна показывать новое значение
    void dispatch(peekInvoiceNumber({ force: true }));
    if (isProviderChanged()) return { invoice, error: providerChangedError(document.title) };
    return { invoice: selectOfferRequestInvoice(getState()), error: null };
};

/** Номер счёта ввели на экране КП: он принадлежит текущему поставщику. */
export const setOfferInvoiceNumber =
    (number: string): AppThunk =>
    (dispatch, getState) => {
        dispatch(offerDocumentActions.setInvoiceNumber({ number, providerId: getState().documentProvider.current?.id ?? null }));
    };

/** Номер счёта, под которым документ вышел с сервера. */
export interface IssuedInvoiceNumber {
    number: string;
    /** Поставщик, на которого ушёл запрос: менеджер мог сменить его, пока ответ в пути */
    providerId: string | null;
    /** Сервер сам записал номер в поле сделки */
    isWrittenByServer: boolean;
}

/**
 * Номер выданного счёта → сделка и его поставщик. Номер, записанный сервером,
 * уже в Битриксе: правится только сделка в сторе, чтобы экраны КП, счёта и
 * отчёта о поставке показали его без перезагрузки. Номер, который ввёл
 * менеджер или который сервер записать не смог, пишется отсюда, сбой документу
 * не мешает: он виден в окне счёта на экране КП, а false отдаётся тому, кто
 * выдавал счёт. Поставщик помечается, только если номер действительно стал
 * номером сделки: иначе пара прежнего номера потерялась бы.
 */
export const adoptIssuedInvoiceNumber =
    ({ number, providerId, isWrittenByServer }: IssuedInvoiceNumber): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { dealId } = state.app;
        let isSaved = true;
        if (isWrittenByServer) {
            const fieldKey = findUfKey(
                state.portal.current?.bitrixDeal?.bitrixfields,
                INVOICE_DEAL_FIELD_CODE.invoiceNumber,
            );
            if (fieldKey) dispatch(appActions.patchDeal({ [fieldKey]: number }));
        } else if (dealId && selectDealInvoiceNumber(state).trim() !== number) {
            isSaved = (await dispatch(writeDealInvoiceNumber(dealId, number))) !== 'failed';
            if (!isSaved) {
                const error = ISSUED_SAVE_ERROR;
                dispatch(offerDocumentActions.setInvoiceSaveError({ field: 'invoiceNumber', error }));
            }
        }
        const dealNumber = selectDealInvoiceNumber(getState()).trim();
        if (dealNumber === number) dispatch(offerDocumentActions.invoiceNumberSaved(number));
        if (providerId && (!dealNumber || dealNumber === number)) {
            dispatch(snapshotActions.invoiceNumberOwned({ number, providerId }));
        }
        return isSaved;
    };

/**
 * Сервер выдал КП с другим номером счёта (прежний занят счётом с другим
 * составом): он взял номер у нумератора поставщика из запроса. В поле сделки
 * сервер пишет его, только когда файлы приняты Битриксом, и о сбое записи в
 * ответе не говорит. Поэтому номер пишется и отсюда: повтор того же значения
 * безвреден, а сбой оставит пару прежнего номера на месте.
 */
export const applyRenumberedInvoice =
    (number: string, providerId: string | null): AppThunk =>
    dispatch => {
        dispatch(offerDocumentActions.setInvoiceNumber({ number, providerId }));
        void dispatch(adoptIssuedInvoiceNumber({ number, providerId, isWrittenByServer: false }));
    };
