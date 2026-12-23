import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
    CASE_FIELD_OF,
    DEFAULT_INVOICE,
    EMPTY_RECIPIENT,
    INITIAL_INVOICE_PEEK,
    INITIAL_PRESENTATION,
    type OfferGeneratedLink,
    type OfferGenerateResult,
    type OfferInvoiceAnswer,
    type OfferInvoiceForm,
    type OfferInvoicePeek,
    type OfferPresentationState,
    type OfferRecipientCaseField,
    type OfferRecipientField,
    type OfferRecipientForm,
    type PresentationDeal,
} from './types';

export interface OfferDocumentState {
    /** Дефолты из сделки/компании подставлены (один раз на сделку) */
    initialized: boolean;
    recipient: OfferRecipientForm;
    /** ИНН в «Кому» менеджер заменил сам: он держится, пока не сменится реквизит */
    recipientInnManual: boolean;
    /** Падеж запрошен у бэка и ещё не пришёл */
    caseLoading: OfferRecipientCaseField[];
    invoice: OfferInvoiceForm;
    /** Менеджер разрешил счёт без ИНН клиента в реквизитах: блокер ИНН снят */
    invoiceWithoutInn: boolean;
    /** Что хранит нумератор счёта у выбранного поставщика (подсказка под номером) */
    invoicePeek: OfferInvoicePeek;
    /** Дата или номер счёта не записались в сделку; null — записалось или писать нечего */
    invoiceSaveError: string | null;
    /**
     * Номер последнего счёта, выданного формой «Выставить счёт» в этой сессии. Лежит
     * отдельно от `invoice`: умолчания экрана КП его не перезаписывают, а форма читает
     * его, открывали экран КП или нет.
     */
    lastIssuedInvoiceNumber: string | null;
    /**
     * Менеджер сменил поставщика: номер счёта из поля сделки взят у нумератора
     * прежнего поставщика, и умолчания экрана КП и формы счёта его больше не
     * подставляют. Само поле сделки не трогаем: его перепишет выдача счёта.
     */
    dealInvoiceNumberStale: boolean;
    /** Презентации сделки и ответ «Документы в продолжение презентации?» */
    presentation: OfferPresentationState;
    generate: OfferGenerateResult;
}

const initialGenerate: OfferGenerateResult = {
    status: 'idle',
    error: null,
    operationId: null,
    links: [],
    warnings: [],
};

const initialState: OfferDocumentState = {
    initialized: false,
    recipient: EMPTY_RECIPIENT,
    recipientInnManual: false,
    caseLoading: [],
    invoice: DEFAULT_INVOICE,
    invoiceWithoutInn: false,
    invoicePeek: INITIAL_INVOICE_PEEK,
    invoiceSaveError: null,
    lastIssuedInvoiceNumber: null,
    dealInvoiceNumberStale: false,
    presentation: INITIAL_PRESENTATION,
    generate: initialGenerate,
};

export const offerDocumentSlice = createSlice({
    name: 'offerDocument',
    initialState,
    reducers: {
        setDefaults(
            state: OfferDocumentState,
            action: PayloadAction<{ recipient: OfferRecipientForm; invoice: Partial<OfferInvoiceForm> }>,
        ) {
            state.recipient = action.payload.recipient;
            state.recipientInnManual = false;
            state.invoice = {
                ...DEFAULT_INVOICE,
                ...action.payload.invoice,
                // номер сделки взят у прежнего поставщика: следующий счёт берёт номер заново
                ...(state.dealInvoiceNumberStale ? { invoiceNumber: '' } : {}),
            };
            state.invoiceWithoutInn = false;
            state.initialized = true;
            state.generate = initialGenerate;
        },
        setRecipientField(state: OfferDocumentState, action: PayloadAction<{ field: OfferRecipientField; value: string }>) {
            const { field, value } = action.payload;
            state.recipient[field] = value;
            // правка ИНН с экрана — замена менеджера: слушатель реквизитов её не перетирает
            if (field === 'inn') state.recipientInnManual = true;
            // пустое имя/должность — пустой падеж, иначе в КП останется старое склонение
            if ((field === 'name' || field === 'position') && !value.trim()) {
                state.recipient[CASE_FIELD_OF[field]] = '';
            }
        },
        /** ИНН в «Кому» из реквизитов или текущего ИНН клиента: замена менеджера снимается */
        syncRecipientInn(state: OfferDocumentState, action: PayloadAction<string>) {
            state.recipient.inn = action.payload;
            state.recipientInnManual = false;
        },
        setRecipientCase(state: OfferDocumentState, action: PayloadAction<{ field: OfferRecipientCaseField; value: string }>) {
            state.recipient[CASE_FIELD_OF[action.payload.field]] = action.payload.value;
        },
        setCaseLoading(state: OfferDocumentState, action: PayloadAction<{ field: OfferRecipientCaseField; loading: boolean }>) {
            const { field, loading } = action.payload;
            state.caseLoading = loading
                ? Array.from(new Set([...state.caseLoading, field]))
                : state.caseLoading.filter(item => item !== field);
        },
        setInvoiceAnswer(state: OfferDocumentState, action: PayloadAction<{ answer: OfferInvoiceAnswer; value: boolean }>) {
            state.invoice[action.payload.answer] = action.payload.value;
        },
        setInvoiceWithoutInn(state: OfferDocumentState, action: PayloadAction<boolean>) {
            state.invoiceWithoutInn = action.payload;
        },
        setInvoiceDate(state: OfferDocumentState, action: PayloadAction<string>) {
            state.invoice.invoiceDate = action.payload;
        },
        setLastIssuedInvoiceNumber(state: OfferDocumentState, action: PayloadAction<string>) {
            state.lastIssuedInvoiceNumber = action.payload;
        },
        setInvoiceNumber(state: OfferDocumentState, action: PayloadAction<string>) {
            state.invoice.invoiceNumber = action.payload;
        },
        /**
         * Поставщика сменили: номер счёта прежнего поставщика больше не годится.
         * Номер экрана КП и выданный в сессии номер сбрасываются, номер сделки
         * не подставляется: следующий счёт берёт номер у нумератора нового.
         */
        dropInvoiceNumber(state: OfferDocumentState) {
            state.invoice.invoiceNumber = '';
            state.lastIssuedInvoiceNumber = null;
            state.dealInvoiceNumberStale = true;
        },
        /** Спросили нумератор для набора реквизитов (null — поставщик ещё не загружен) */
        invoicePeekStarted(state: OfferDocumentState, action: PayloadAction<number | null>) {
            state.invoicePeek = { status: 'loading', rqId: action.payload, value: null };
        },
        invoicePeekLoaded(state: OfferDocumentState, action: PayloadAction<{ rqId: number; value: string }>) {
            // пока ждали, поставщика сменили: ответ чужого поставщика не нужен
            if (state.invoicePeek.rqId !== action.payload.rqId) return;
            state.invoicePeek = { status: 'ready', rqId: action.payload.rqId, value: action.payload.value };
        },
        invoicePeekFailed(state: OfferDocumentState, action: PayloadAction<number>) {
            if (state.invoicePeek.rqId !== action.payload) return;
            state.invoicePeek = { status: 'failed', rqId: action.payload, value: null };
        },
        setInvoiceSaveError(state: OfferDocumentState, action: PayloadAction<string | null>) {
            state.invoiceSaveError = action.payload;
        },
        presentationLoading(state: OfferDocumentState) {
            state.presentation.status = 'loading';
        },
        presentationLoaded(state: OfferDocumentState, action: PayloadAction<PresentationDeal[]>) {
            const { presentation } = state;
            presentation.status = 'ready';
            presentation.items = action.payload;
            // выбранной презентации в списке больше нет — выбор снимается
            if (presentation.dealId !== null && !action.payload.some(item => item.id === presentation.dealId)) {
                presentation.dealId = null;
            }
        },
        presentationFailed(state: OfferDocumentState) {
            state.presentation.status = 'failed';
        },
        setPresentationAnswer(state: OfferDocumentState, action: PayloadAction<boolean>) {
            state.presentation.answer = action.payload;
        },
        setPresentationDeal(state: OfferDocumentState, action: PayloadAction<number | null>) {
            state.presentation.dealId = action.payload;
        },
        generateStarted(state: OfferDocumentState) {
            state.generate = { ...initialGenerate, status: 'generating' };
        },
        generateDone(
            state: OfferDocumentState,
            action: PayloadAction<{
                operationId: string | null;
                links: OfferGeneratedLink[];
                warnings: string[];
            }>,
        ) {
            state.generate = { ...initialGenerate, status: 'done', ...action.payload };
        },
        generateFailed(state: OfferDocumentState, action: PayloadAction<string>) {
            state.generate = { ...initialGenerate, status: 'error', error: action.payload };
        },
        generateReset(state: OfferDocumentState) {
            state.generate = initialGenerate;
        },
        /** Новая сделка в плейсменте (setAppData-слушатель) — дефолты считаются заново */
        reset() {
            return initialState;
        },
    },
});

export const offerDocumentActions = offerDocumentSlice.actions;
export const offerDocumentReducer = offerDocumentSlice.reducer;
