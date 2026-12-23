import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SupplyFormItem } from './dto';
import {
    SUPPLY_REPORT_DEFAULT_FORMAT,
    type SupplyFormFile,
    type SupplyFormStatus,
    type SupplyGenerateResult,
    type SupplyReportDraft,
    type SupplyReportFormat,
} from './types';

export interface SupplyReportState {
    formStatus: SupplyFormStatus;
    formError: string | null;
    /** 15 полей формы отчёта с текущими значениями */
    items: SupplyFormItem[];
    /**
     * Черновик блока «Поставка» для слепка сделки: поля, которым нет места в
     * сделке. Приходит из слепка сделки и меняется правкой формы; без
     * открытой формы остаётся тем, что пришло, и уходит в слепок как есть.
     */
    draft: SupplyReportDraft;
    /** Поле формы, которое сейчас пишется в сделку */
    savingField: string | null;
    /** Почему последнее поле не записалось в сделку */
    saveError: string | null;
    /** Файлы по коду поля (current_contract / current_invoice) */
    files: Record<string, SupplyFormFile>;
    /**
     * «Запустить процесс поставки» — после отчёта создать/обновить заявку RPA.
     * По умолчанию выключено: заявку менеджер запускает осознанно. Значение
     * живёт только в состоянии экрана и нигде не сохраняется (ни в слепке
     * сделки, ни в настройках), поэтому каждый новый отчёт начинается с «выкл».
     */
    needProcess: boolean;
    /**
     * Формат отчёта: Word или сразу PDF. Выбор менеджера запоминается в браузере
     * (lib/supply-report-format-storage.util.ts) и переживает новую сделку;
     * в слепок сделки не попадает.
     */
    format: SupplyReportFormat;
    /** Открытая заявка RPA этой сделки; null — заявки нет, init-supply создаст */
    rpaId: number | null;
    generate: SupplyGenerateResult;
}

const initialGenerate: SupplyGenerateResult = {
    status: 'idle',
    error: null,
    link: null,
    rpaId: null,
};

const initialState: SupplyReportState = {
    formStatus: 'idle',
    formError: null,
    items: [],
    draft: {},
    savingField: null,
    saveError: null,
    files: {},
    needProcess: false,
    format: SUPPLY_REPORT_DEFAULT_FORMAT,
    rpaId: null,
    generate: initialGenerate,
};

export const supplyReportSlice = createSlice({
    name: 'supplyReport',
    initialState,
    reducers: {
        formLoading(state: SupplyReportState) {
            state.formStatus = 'loading';
            state.formError = null;
        },
        formLoaded(state: SupplyReportState, action: PayloadAction<SupplyFormItem[]>) {
            state.items = action.payload;
            state.formStatus = 'ready';
        },
        formFailed(state: SupplyReportState, action: PayloadAction<string>) {
            state.formStatus = 'error';
            state.formError = action.payload;
        },
        setValue(state: SupplyReportState, action: PayloadAction<{ code: string; value: SupplyFormItem['value'] }>) {
            const item = state.items.find(entry => entry.code === action.payload.code);
            if (item) item.value = action.payload.value;
        },
        setDraft(state: SupplyReportState, action: PayloadAction<SupplyReportDraft>) {
            state.draft = action.payload;
        },
        fieldSaving(state: SupplyReportState, action: PayloadAction<string>) {
            state.savingField = action.payload;
            state.saveError = null;
        },
        fieldSaved(state: SupplyReportState) {
            state.savingField = null;
        },
        fieldSaveFailed(state: SupplyReportState, action: PayloadAction<string>) {
            state.savingField = null;
            state.saveError = action.payload;
        },
        setFile(state: SupplyReportState, action: PayloadAction<{ code: string; file: SupplyFormFile | null }>) {
            const { code, file } = action.payload;
            if (file) state.files[code] = file;
            else delete state.files[code];
            const item = state.items.find(entry => entry.code === code);
            // бэк по значению понимает, есть ли файл: имя — есть, null — снять
            if (item) item.value = file ? file.filename : null;
        },
        setNeedProcess(state: SupplyReportState, action: PayloadAction<boolean>) {
            state.needProcess = action.payload;
        },
        /** Другой формат: готовый отчёт собран в прежнем, его ссылка устарела */
        setFormat(state: SupplyReportState, action: PayloadAction<SupplyReportFormat>) {
            if (state.format === action.payload) return;
            state.format = action.payload;
            if (state.generate.status === 'done' || state.generate.status === 'error') {
                state.generate = initialGenerate;
            }
        },
        setRpaId(state: SupplyReportState, action: PayloadAction<number | null>) {
            state.rpaId = action.payload;
        },
        generateStarted(state: SupplyReportState) {
            state.generate = { ...initialGenerate, status: 'generating' };
        },
        generateDone(state: SupplyReportState, action: PayloadAction<{ link: string; rpaId: number | null }>) {
            state.generate = { ...initialGenerate, status: 'done', ...action.payload };
            if (action.payload.rpaId) state.rpaId = action.payload.rpaId;
        },
        generateFailed(state: SupplyReportState, action: PayloadAction<string>) {
            state.generate = { ...initialGenerate, status: 'error', error: action.payload };
        },
        /**
         * Режим вариантов сменился: готовый отчёт и ошибка прежней проверки
         * устарели, участники заявки поставки теперь другие. Идущее формирование
         * не трогаем.
         */
        generateStale(state: SupplyReportState) {
            if (state.generate.status === 'done' || state.generate.status === 'error') {
                state.generate = initialGenerate;
            }
        },
        /** Новая сделка в плейсменте (setAppData-слушатель) — всё заново, кроме формата: он выбор менеджера */
        reset(state: SupplyReportState) {
            return { ...initialState, format: state.format };
        },
    },
});

export const supplyReportActions = supplyReportSlice.actions;
export const supplyReportReducer = supplyReportSlice.reducer;
