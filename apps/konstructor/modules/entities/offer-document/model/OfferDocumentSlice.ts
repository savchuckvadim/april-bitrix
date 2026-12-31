import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
// прямыми путями: баррели слепка и сервисного периода тянут thunk'и
import { serviceOfferActions } from '../../service-offer/model/ServiceOfferSlice';
import { snapshotActions } from '../../snapshot/model/SnapshotSlice';
import type { InvoiceDealField } from '../lib/invoice-deal-field.util';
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
    /**
     * Чей номер в `invoice.invoiceNumber`: поставщик, у нумератора которого он
     * взят или при котором его ввели. Номер другого поставщика экран и запрос не
     * берут (selectOfferInvoice); вернули поставщика — номер снова годен. null —
     * неизвестно: номер годится любому.
     */
    invoiceNumberProviderId: string | null;
    /** Номер ввели или взяли у нумератора, а в сделку он ещё не записан: уход с поля его запишет */
    isInvoiceNumberUnsaved: boolean;
    /** Менеджер разрешил счёт без ИНН клиента в реквизитах: блокер ИНН снят */
    invoiceWithoutInn: boolean;
    /** Что хранит нумератор счёта у выбранного поставщика (подсказка под номером) */
    invoicePeek: OfferInvoicePeek;
    /** Что из даты и номера счёта не записалось в сделку: у каждого поля своя подсказка */
    invoiceSaveErrors: Partial<Record<InvoiceDealField, string>>;
    /**
     * Номер последнего счёта, выданного формой «Выставить счёт» в этой сессии. Лежит
     * отдельно от `invoice`: умолчания экрана КП его не перезаписывают, а форма читает
     * его, открывали экран КП или нет.
     */
    lastIssuedInvoiceNumber: string | null;
    /** Поставщик, на которого выдан этот счёт: номер годится только ему */
    lastIssuedInvoiceProviderId: string | null;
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
    invoiceNumberProviderId: null,
    isInvoiceNumberUnsaved: false,
    invoiceWithoutInn: false,
    invoicePeek: INITIAL_INVOICE_PEEK,
    invoiceSaveErrors: {},
    lastIssuedInvoiceNumber: null,
    lastIssuedInvoiceProviderId: null,
    presentation: INITIAL_PRESENTATION,
    generate: initialGenerate,
};

export const offerDocumentSlice = createSlice({
    name: 'offerDocument',
    initialState,
    reducers: {
        setDefaults(
            state: OfferDocumentState,
            action: PayloadAction<{
                recipient: OfferRecipientForm;
                invoice: Partial<OfferInvoiceForm>;
                /** Чей номер из сделки (selectDealInvoiceNumberOwner); не передан — неизвестно */
                invoiceNumberProviderId?: string | null;
            }>,
        ) {
            state.recipient = action.payload.recipient;
            state.recipientInnManual = false;
            state.invoice = { ...DEFAULT_INVOICE, ...action.payload.invoice };
            state.invoiceNumberProviderId = action.payload.invoiceNumberProviderId ?? null;
            state.isInvoiceNumberUnsaved = false;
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
        /** Счёт выдан формой «Выставить счёт»: номер и поставщик, на которого выдан */
        setLastIssuedInvoiceNumber(
            state: OfferDocumentState,
            action: PayloadAction<{ number: string; providerId: string | null }>,
        ) {
            state.lastIssuedInvoiceNumber = action.payload.number;
            state.lastIssuedInvoiceProviderId = action.payload.providerId;
        },
        /** Номер ввели или взяли у нумератора: он принадлежит текущему поставщику */
        setInvoiceNumber(
            state: OfferDocumentState,
            action: PayloadAction<{ number: string; providerId: string | null }>,
        ) {
            state.invoice.invoiceNumber = action.payload.number;
            state.invoiceNumberProviderId = action.payload.providerId;
            state.isInvoiceNumberUnsaved = true;
        },
        /** Этот номер теперь в сделке; пока запись шла, ввели другой — он и подсказка о нём остаются */
        invoiceNumberSaved(state: OfferDocumentState, action: PayloadAction<string>) {
            if (state.invoice.invoiceNumber.trim() === action.payload) state.isInvoiceNumberUnsaved = false;
            if (!state.isInvoiceNumberUnsaved) delete state.invoiceSaveErrors.invoiceNumber;
        },
        /**
         * Менеджер ушёл от поставщика: номера, чей поставщик неизвестен, с этого
         * момента считаются номерами прежнего (payload). Номер не стирается:
         * вернули того поставщика — номер снова годен.
         */
        claimInvoiceNumbers(state: OfferDocumentState, action: PayloadAction<string>) {
            if (!state.invoiceNumberProviderId && state.invoice.invoiceNumber.trim()) {
                state.invoiceNumberProviderId = action.payload;
            }
            if (!state.lastIssuedInvoiceProviderId && state.lastIssuedInvoiceNumber) {
                state.lastIssuedInvoiceProviderId = action.payload;
            }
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
        setInvoiceSaveError(
            state: OfferDocumentState,
            action: PayloadAction<{ field: InvoiceDealField; error: string | null }>,
        ) {
            const { field, error } = action.payload;
            if (error) state.invoiceSaveErrors[field] = error;
            else delete state.invoiceSaveErrors[field];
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
    extraReducers: builder => {
        // у периода отдела сервиса свой счёт и свои готовые документы: шапка заполнится заново
        builder.addCase(serviceOfferActions.periodOpened, () => initialState);
        // чей номер сделки, выяснилось: тот же номер на экране КП и выданный в сессии получают того же поставщика
        builder.addCase(snapshotActions.invoiceNumberOwned, (state, { payload }) => {
            if (state.invoice.invoiceNumber.trim() === payload.number) state.invoiceNumberProviderId = payload.providerId;
            if (state.lastIssuedInvoiceNumber === payload.number) state.lastIssuedInvoiceProviderId = payload.providerId;
        });
    },
});

export const offerDocumentActions = offerDocumentSlice.actions;
export const offerDocumentReducer = offerDocumentSlice.reducer;
