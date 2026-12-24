import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { OfferPdfSnapshot } from '../../offer-pdf/model/types';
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
     * Чей номер счёта в сделке: из слепка сделки при входе, дальше — каждый
     * раз, когда номер пишут в сделку (экран КП, выдача счёта, смена номера
     * бэком). Пишется в слепок; номер другого поставщика не подставляется.
     */
    invoiceNumberOwner: InvoiceNumberOwner | null;
    error: string | null;
    /** Сохранение слепка v2 (POST upsert) */
    saveStatus: SnapshotSaveStatus;
    saveError: string | null;
}

const initialState: SnapshotState = {
    status: 'idle',
    warnings: [],
    templateId: null,
    rqId: null,
    provider: null,
    invoiceNumberOwner: null,
    error: null,
    saveStatus: 'idle',
    saveError: null,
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
        /** Номер счёта сделки и его поставщик (из слепка сделки или после записи номера в сделку) */
        invoiceNumberOwned(state, action: PayloadAction<InvoiceNumberOwner>) {
            state.invoiceNumberOwner = action.payload;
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
         * в сторе и есть слепок сделки. Статус «восстановлен» без раскладки, чтобы
         * вход `/` не ждал слепка, который никто не запрашивал.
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
});

// Деструктуризация вместо экспорта slice.actions целиком — обход TS2742
const {
    started,
    restored,
    providerRestored,
    invoiceNumberOwned,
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
    invoiceNumberOwned,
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
export const selectSnapshotSaveStatus = (state: WithSnapshot) =>
    state.snapshot.saveStatus;
export const selectSnapshotSaveError = (state: WithSnapshot) =>
    state.snapshot.saveError;
