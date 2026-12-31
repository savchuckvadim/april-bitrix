import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { OfferPdfSnapshot } from '../../offer-pdf/model/types';
// прямым путём: баррель тянет thunk'и, а они — этот слайс
import { serviceOfferActions } from '../../service-offer/model/ServiceOfferSlice';
import type { InvoiceNumberOwner, SnapshotDocumentDrafts, SnapshotProvider } from './types';

/** Сохранение слепка закончено; без данных — обычное сохранение. */
export interface SaveDonePayload {
    /** Открытый вариант записывает сам вызывающий (и ждёт запись): слушатель его не пишет */
    variantsWrittenByCaller?: boolean;
}

/**
 * Состояние восстановления слепка сделки («вспоминание»).
 * idle → loading → restored | none | error.
 * none = слепка нет (нормальный флоу новой сделки), error — не блокирует.
 */
export type SnapshotStatus = 'idle' | 'loading' | 'restored' | 'none' | 'error';
export type SnapshotSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/** Номер счёта, чьего поставщика назвал журнал, и сделка, в которой его спросили. */
export interface JournalOwnedNumber {
    dealId: number;
    number: string;
}

export interface SnapshotState {
    status: SnapshotStatus;
    /** Ворнинги маппинга v1→v2 + битые поля parse-v1 (не блокируют) */
    warnings: string[];
    /** Word-шаблон из слепка (легаси читал, но не писал — чиним асимметрию) */
    templateId: number | null;
    /** Выбранный реквизит клиента из слепка; null — первый подходящего типа */
    rqId: number | null;
    /**
     * Поставщик, которого помнит слепок сделки: подсказка выбора при входе, если
     * поле сделки поставщика не назвало. Вариант и заготовка её не трогают.
     */
    provider: SnapshotProvider | null;
    /**
     * Чей номер счёта в сделке: из слепка сделки при входе (invoiceOwnerRestored),
     * дальше — каждый раз, когда номер пишут в сделку (invoiceNumberOwned: экран
     * КП, выдача счёта, смена номера бэком) или менеджер уходит от поставщика
     * номера (invoiceNumberClaimed). Номер другого поставщика не подставляется.
     */
    invoiceNumberOwner: InvoiceNumberOwner | null;
    /**
     * Владелец номера — догадка: слепок сделки не прочитался или номер выдан не
     * в этой вкладке, и он достался поставщику, от которого ушёл менеджер.
     * Запись сервера её перебивает.
     */
    isInvoiceOwnerGuessed: boolean;
    /** Пары из копии в браузере: годятся, когда слепок этого номера не помнит */
    rememberedInvoiceOwners: InvoiceNumberOwner[];
    /**
     * Номер счёта сделки, чьего поставщика назвал журнал счетов: журнал главнее
     * записи слепка, и её сверка (confirmByRecord, уступка догадки) владельца
     * этого номера больше не меняет. Сделка рядом: срез при смене сделки не
     * сбрасывается.
     */
    journalOwnedNumber: JournalOwnedNumber | null;
    error: string | null;
    /** Сохранение слепка v2 (POST upsert) */
    saveStatus: SnapshotSaveStatus;
    saveError: string | null;
    /**
     * Слепок записан в этой сессии хотя бы раз: у сделки теперь есть сохранённая
     * сборка, даже если на входе слепка не было (status остаётся 'none'). Не
     * сбрасывается и при ⟳: стор живёт одну сделку, ⟳ слепок заново не читает.
     */
    savedInSession: boolean;
}

const initialState: SnapshotState = {
    status: 'idle',
    warnings: [],
    templateId: null,
    rqId: null,
    provider: null,
    invoiceNumberOwner: null,
    isInvoiceOwnerGuessed: false,
    rememberedInvoiceOwners: [],
    journalOwnedNumber: null,
    error: null,
    saveStatus: 'idle',
    saveError: null,
    savedInSession: false,
};

const snapshotSlice = createSlice({
    name: 'snapshot',
    initialState,
    reducers: {
        started(state) {
            state.status = 'loading';
            state.error = null;
        },
        restored(
            state,
            action: PayloadAction<{
                warnings: string[];
                templateId: number | null;
                rqId: number | null;
                /** Стиль КП живёт в своём слайсе (offerPdf) — его забирает слушатель */
                pdf: OfferPdfSnapshot | null;
            }>,
        ) {
            state.status = 'restored';
            state.warnings = action.payload.warnings;
            state.templateId = action.payload.templateId;
            state.rqId = action.payload.rqId;
        },
        /**
         * Слепок сделки помнит поставщика. Приходит ДО раскладки строк: слушатель
         * налога сверяет цены слепка уже с этим поставщиком, и второго круга
         * ×1.05 / ÷1.05 нет.
         */
        providerRestored(state, action: PayloadAction<SnapshotProvider>) {
            state.provider = action.payload;
        },
        /**
         * Пара «номер счёта — поставщик» из слепка сделки при входе: она уже
         * записана. Номер, полученный в этой сессии раньше, новее слепка: его
         * пара остаётся.
         */
        invoiceOwnerRestored(state, action: PayloadAction<InvoiceNumberOwner>) {
            state.invoiceNumberOwner ??= action.payload;
        },
        /** Пары из браузера: прочитаны при входе или когда в сделке нашёлся незнакомый номер */
        invoiceOwnersRemembered(state, action: PayloadAction<InvoiceNumberOwner[]>) {
            state.rememberedInvoiceOwners = action.payload;
        },
        /** Номер счёта записан в сделку при этом поставщике: пара уходит в слепок сделки (invoice-owner.listener) */
        invoiceNumberOwned(state, action: PayloadAction<InvoiceNumberOwner>) {
            state.invoiceNumberOwner = action.payload;
            state.isInvoiceOwnerGuessed = false;
        },
        /**
         * Журнал счетов назвал поставщика номера сделки. Идёт перед
         * invoiceNumberOwned (или вместо него, если владелец тот же): запись
         * слепка этого владельца уже не перебьёт.
         */
        invoiceOwnerJournalConfirmed(state, action: PayloadAction<JournalOwnedNumber>) {
            state.journalOwnedNumber = action.payload;
        },
        /** Менеджер сменил поставщика: ничей номер сделки остаётся за прежним. Пару пишет слушатель смены. */
        invoiceNumberClaimed(state, action: PayloadAction<InvoiceNumberOwner & { isGuess?: boolean }>) {
            const { number, providerId, isGuess = false } = action.payload;
            state.invoiceNumberOwner = { number, providerId };
            state.isInvoiceOwnerGuessed = isGuess || state.status === 'error';
        },
        /**
         * Слепок сделки или периода сервисного отдела разложен: его черновики
         * документов заменяют текущие целиком, слепок без них даёт пустые.
         * Варианты и избранное это действие не шлют. Черновики живут в своих
         * слайсах — их забирает слушатель.
         */
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- тип нужен слушателю
        documentsRestored(_state, _action: PayloadAction<SnapshotDocumentDrafts>) {
            // состояние слепка не меняется: действие только для слушателя
        },
        none(state) {
            state.status = 'none';
        },
        /**
         * Сделка создана из конструктора, и слепок её сборки уже записан: сборка
         * в сторе и есть слепок сделки (или в сделке лежит более поздний — тогда его
         * покажет ⟳). Статус «восстановлен» без раскладки, чтобы вход `/` не ждал
         * слепка, который никто не запрашивал.
         */
        adopted(state) {
            state.status = 'restored';
        },
        failed(state, action: PayloadAction<string>) {
            state.status = 'error';
            state.error = action.payload;
        },
        saveStarted(state) {
            state.saveStatus = 'saving';
            state.saveError = null;
        },
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- тип нужен слушателю saveDone
        saveDone(state, _action: PayloadAction<SaveDonePayload | undefined>) {
            state.saveStatus = 'saved';
            state.savedInSession = true;
        },
        saveFailed(state, action: PayloadAction<string>) {
            state.saveStatus = 'error';
            state.saveError = action.payload;
        },
        saveReset(state) {
            state.saveStatus = 'idle';
            state.saveError = null;
        },
        /** Выбор Word-шаблона → в слепок (легаси читал templateId, но не писал) */
        setTemplateId(state, action: PayloadAction<number | null>) {
            state.templateId = action.payload;
        },
        /** Выбор реквизита клиента → в слепок, чтобы после перезагрузки был тот же */
        setRqId(state, action: PayloadAction<number | null>) {
            state.rqId = action.payload;
        },
        reset() {
            return initialState;
        },
    },
    extraReducers: builder => {
        // у каждого периода отдела сервиса свой поставщик и свой номер счёта: их принесёт его слепок
        builder.addCase(serviceOfferActions.periodOpened, state => {
            state.provider = null;
            state.invoiceNumberOwner = null;
            state.isInvoiceOwnerGuessed = false;
            state.journalOwnedNumber = null;
        });
    },
});

// Деструктуризация вместо экспорта slice.actions целиком — обход TS2742
const {
    started,
    restored,
    providerRestored,
    invoiceOwnerRestored,
    invoiceOwnersRemembered,
    invoiceNumberOwned,
    invoiceNumberClaimed,
    invoiceOwnerJournalConfirmed,
    documentsRestored,
    none,
    adopted,
    failed,
    saveStarted,
    saveDone,
    saveFailed,
    saveReset,
    setTemplateId,
    setRqId,
    reset,
} = snapshotSlice.actions;
export const snapshotActions = {
    started,
    restored,
    providerRestored,
    invoiceOwnerRestored,
    invoiceOwnersRemembered,
    invoiceNumberOwned,
    invoiceNumberClaimed,
    invoiceOwnerJournalConfirmed,
    documentsRestored,
    none,
    adopted,
    failed,
    saveStarted,
    saveDone,
    saveFailed,
    saveReset,
    setTemplateId,
    setRqId,
    reset,
};
export const snapshotReducer = snapshotSlice.reducer;

interface WithSnapshot {
    snapshot: SnapshotState;
}

export const selectSnapshotStatus = (state: WithSnapshot) =>
    state.snapshot.status;
export const selectSnapshotWarnings = (state: WithSnapshot) =>
    state.snapshot.warnings;
export const selectSnapshotTemplateId = (state: WithSnapshot) =>
    state.snapshot.templateId;
export const selectSnapshotRqId = (state: WithSnapshot) => state.snapshot.rqId;
export const selectSnapshotProvider = (state: WithSnapshot) =>
    state.snapshot.provider;
export const selectSnapshotRestored = (state: WithSnapshot) =>
    state.snapshot.status === 'restored';
/** Слепок сделки прочитан, его нет или он не прочитался: ждать от него больше нечего. */
export const selectIsSnapshotSettled = ({ snapshot }: WithSnapshot): boolean =>
    snapshot.status === 'restored' || snapshot.status === 'none' || snapshot.status === 'error';
export const selectSnapshotSaveStatus = (state: WithSnapshot) =>
    state.snapshot.saveStatus;
export const selectSnapshotSaveError = (state: WithSnapshot) =>
    state.snapshot.saveError;
/** Владельца номера назвал журнал счетов этой сделки: сверка с записью слепка его не меняет. */
export const isJournalOwnedNumber = (
    snapshot: Pick<SnapshotState, 'journalOwnedNumber'>,
    dealId: number | null,
    number: string,
): boolean => snapshot.journalOwnedNumber?.dealId === dealId && snapshot.journalOwnedNumber.number === number;
