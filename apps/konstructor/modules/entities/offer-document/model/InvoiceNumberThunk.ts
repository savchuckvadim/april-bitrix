import { findUfKey } from '@workspace/pbx';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk } from '@/modules/app/model/store';
import { DEAL_FIELD_NOT_FOUND, updateDealField } from '../../deal';
// прямым путём: баррель слепка тянет его thunk'и
import { snapshotActions } from '../../snapshot/model/SnapshotSlice';
import type { OfferInvoice } from '../../document-payload/model/dto';
import { InvoiceCounterHelper } from '../lib/api/invoice-counter-helper';
import { INVOICE_DEAL_FIELD_CODE, toInvoiceDealValue, type InvoiceDealField } from '../lib/invoice-deal-field.util';
import { providerRqId } from '../lib/invoice-number.util';
import { isNumberOfProvider } from '../lib/invoice-number-owner.util';
import { isInvoiceRequested } from '../lib/invoice-request.util';
import { selectDealInvoiceNumber, selectOfferInvoice, selectOfferRequestInvoice } from '../lib/select-invoice';
import { offerDocumentActions } from './OfferDocumentSlice';

const counter = new InvoiceCounterHelper();

const SAVE_ERROR = 'Дата или номер счёта не записались в сделку. Формированию это не мешает.';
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
 * Дата или номер счёта из состояния → поле сделки (так же, как экран договора
 * пишет `first_pay_date`). Поля нет на портале — молча пропускаем; другая
 * ошибка — ненавязчивая подсказка на экране. Формирование не блокирует ни то,
 * ни другое. Номер другого поставщика (скрыт на экране) не пишется: поле
 * сделки с ним не стирается. Номер, который не меняли, тоже не пишется: в
 * сделке уже мог появиться новый, выданный в другой вкладке. Номер помечается
 * текущим поставщиком.
 */
export const saveOfferInvoiceField =
    (field: InvoiceDealField): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const dealId = state.app.dealId;
        if (!dealId) return;
        const providerId = state.documentProvider.current?.id ?? null;
        if (field === 'invoiceNumber' && !isNumberOfProvider(state.offerDocument.invoiceNumberProviderId, providerId)) {
            return;
        }
        const value = toInvoiceDealValue(selectOfferInvoice(state)[field]);
        const settle = (): void => {
            dispatch(offerDocumentActions.setInvoiceSaveError(null));
            if (field === 'invoiceNumber' && value && providerId) {
                dispatch(snapshotActions.invoiceNumberOwned({ number: value, providerId }));
            }
        };
        if (field === 'invoiceNumber' && value === selectDealInvoiceNumber(state).trim()) return settle();
        const result = await dispatch(updateDealField({ dealId, value, fieldCode: INVOICE_DEAL_FIELD_CODE[field] }));
        if (!updateDealField.rejected.match(result)) return settle();
        if (result.payload === DEAL_FIELD_NOT_FOUND) return;
        console.warn('offer-document: поле счёта не записано в сделку', result.payload);
        dispatch(offerDocumentActions.setInvoiceSaveError(SAVE_ERROR));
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
 * `next` не зовётся и счётчик не растёт. Возвращает счёт для запроса; не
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
    if (!isInvoiceRequested(invoice) || invoice.invoiceNumber) return { invoice, error: null };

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
 * не мешает. Поставщик помечается, только если номер действительно стал номером
 * сделки: иначе пара прежнего номера потерялась бы.
 */
export const adoptIssuedInvoiceNumber =
    ({ number, providerId, isWrittenByServer }: IssuedInvoiceNumber): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { dealId } = state.app;
        if (isWrittenByServer) {
            const fieldKey = findUfKey(
                state.portal.current?.bitrixDeal?.bitrixfields,
                INVOICE_DEAL_FIELD_CODE.invoiceNumber,
            );
            if (fieldKey) dispatch(appActions.patchDeal({ [fieldKey]: number }));
        } else if (dealId && selectDealInvoiceNumber(state).trim() !== number) {
            await dispatch(
                updateDealField({ dealId, value: number, fieldCode: INVOICE_DEAL_FIELD_CODE.invoiceNumber }),
            );
        }
        const dealNumber = selectDealInvoiceNumber(getState()).trim();
        if (providerId && (!dealNumber || dealNumber === number)) {
            dispatch(snapshotActions.invoiceNumberOwned({ number, providerId }));
        }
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
