import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
// прямым путём: баррель тянет thunk'и
import { serviceOfferActions } from '../../service-offer/model/ServiceOfferSlice';
import { supplyDraftTouched } from '../lib/supply-draft.util';
import type { SupplyFormItem } from './dto';
import {
    SUPPLY_REPORT_DEFAULT_FORMAT,
    type SupplyDraftFile,
    type SupplyFormFile,
    type SupplyFormStatus,
    type SupplyGenerateResult,
    type SupplyReportDraft,
    type SupplyReportFormat,
    type SupplyRpaSearchStatus,
} from './types';

export interface SupplyReportState {
    formStatus: SupplyFormStatus;
    formError: string | null;
    /** 15 полей формы отчёта с текущими значениями */
    items: SupplyFormItem[];
    /**
     * Форма, как её отдал бэк (с умолчаниями списков): к ней возвращаются поля
     * черновика, когда черновик сменился при открытой форме (другой период
     * сервисного отдела).
     */
    defaults: SupplyFormItem[];
    /**
     * Черновик блока «Поставка» для слепка сделки: поля, которым нет места в
     * сделке и которые менеджер правил. Приходит из слепка сделки (периода) и
     * меняется правкой формы; без открытой формы уходит в слепок как пришёл.
     */
    draft: SupplyReportDraft;
    /** Черновик, который уже лежит в слепке на сервере: тот же — сохранять нечего */
    savedDraft: SupplyReportDraft;
    /**
     * Поля, которые правил менеджер: в этой сессии или раньше (коды черновика).
     * Умолчания формы и подстановка номера сюда не попадают: их не пишут ни
     * в черновик, ни в сделку, созданную позже.
     */
    touched: string[];
    /** Поля, которые сейчас пишутся в сделку: у каждого своя крутилка */
    saving: string[];
    /** Поля, выбор которых сменился во время записи: после неё уйдёт последний выбор */
    resaveQueued: string[];
    /** Почему поле не записалось в сделку: у каждого поля своя причина, пока его не запишут */
    saveErrors: Record<string, string>;
    /**
     * Файлы, приложенные в этой сессии, по коду поля (current_contract /
     * current_invoice): на бэк уходят содержимым. Файл, который лежал в сделке
     * раньше, стоит в значении поля ссылкой.
     */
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
    /** Чем закончился поиск открытой заявки: «нет заявки» и «Битрикс не ответил» — разные вещи */
    rpaSearch: SupplyRpaSearchStatus;
    generate: SupplyGenerateResult;
}

const initialGenerate: SupplyGenerateResult = {
    status: 'idle',
    error: null,
    link: null,
    file: null,
    rpaId: null,
    warnings: [],
    printedInvoiceNumber: '',
};

const initialState: SupplyReportState = {
    formStatus: 'idle',
    formError: null,
    items: [],
    defaults: [],
    draft: {},
    savedDraft: {},
    touched: [],
    saving: [],
    resaveQueued: [],
    saveErrors: {},
    files: {},
    needProcess: false,
    format: SUPPLY_REPORT_DEFAULT_FORMAT,
    rpaId: null,
    rpaSearch: 'pending',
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
        /** Форма пришла с бэка: её умолчания запоминаются отдельно от значений */
        formOpened(state: SupplyReportState, action: PayloadAction<{ items: SupplyFormItem[]; defaults: SupplyFormItem[] }>) {
            state.items = action.payload.items;
            state.defaults = action.payload.defaults;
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
        /** Поле правил менеджер */
        touch(state: SupplyReportState, action: PayloadAction<string>) {
            if (!state.touched.includes(action.payload)) state.touched.push(action.payload);
        },
        /** Значение снова поставил экран: правкой менеджера поле больше не считается */
        untouch(state: SupplyReportState, action: PayloadAction<string>) {
            state.touched = state.touched.filter(code => code !== action.payload);
        },
        setDraft(state: SupplyReportState, action: PayloadAction<SupplyReportDraft>) {
            state.draft = action.payload;
        },
        /** Черновик записан со слепком; пока он писался, его могли снова поменять */
        draftSaved(state: SupplyReportState, action: PayloadAction<SupplyReportDraft>) {
            state.savedDraft = action.payload;
        },
        /** Черновик из слепка: заменяет прежний целиком, его поля считаются правленными менеджером */
        draftRestored(state: SupplyReportState, action: PayloadAction<SupplyReportDraft>) {
            state.draft = action.payload;
            state.savedDraft = action.payload;
            state.touched = supplyDraftTouched(action.payload);
        },
        /** Файл лёг в сделку: его имя запоминает черновик; null — файл убран или его id неизвестен */
        fileNamed(state: SupplyReportState, action: PayloadAction<{ code: string; file: SupplyDraftFile | null }>) {
            const { code, file } = action.payload;
            const draft = { ...state.draft };
            if (file) draft[code] = file;
            else delete draft[code];
            state.draft = draft;
        },
        fieldSaving(state: SupplyReportState, action: PayloadAction<string>) {
            if (!state.saving.includes(action.payload)) state.saving.push(action.payload);
            delete state.saveErrors[action.payload];
        },
        /** В сделке то же, что на экране: записали или менеджер вернул прежнее значение */
        fieldSaved(state: SupplyReportState, action: PayloadAction<string>) {
            state.saving = state.saving.filter(code => code !== action.payload);
            delete state.saveErrors[action.payload];
        },
        fieldSaveFailed(state: SupplyReportState, action: PayloadAction<{ code: string; message: string }>) {
            state.saving = state.saving.filter(code => code !== action.payload.code);
            state.saveErrors[action.payload.code] = action.payload.message;
        },
        fieldResaveQueued(state: SupplyReportState, action: PayloadAction<string>) {
            if (!state.resaveQueued.includes(action.payload)) state.resaveQueued.push(action.payload);
        },
        fieldResaveTaken(state: SupplyReportState, action: PayloadAction<string>) {
            state.resaveQueued = state.resaveQueued.filter(code => code !== action.payload);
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
        /** Поиск закончен: номер открытой заявки, null — открытой нет */
        setRpaId(state: SupplyReportState, action: PayloadAction<number | null>) {
            state.rpaId = action.payload;
            state.rpaSearch = 'done';
        },
        /** Битрикс не ответил, есть ли открытая заявка: при отправке её ищет init-supply */
        rpaSearchFailed(state: SupplyReportState) {
            state.rpaSearch = 'failed';
        },
        generateStarted(state: SupplyReportState) {
            state.generate = { ...initialGenerate, status: 'generating' };
        },
        generateDone(
            state: SupplyReportState,
            action: PayloadAction<
                Pick<SupplyGenerateResult, 'rpaId' | 'printedInvoiceNumber'> & {
                    link: string;
                    file?: string;
                    warnings?: string[];
                }
            >,
        ) {
            state.generate = { ...initialGenerate, status: 'done', ...action.payload };
            if (action.payload.rpaId) state.rpaId = action.payload.rpaId;
        },
        generateFailed(state: SupplyReportState, action: PayloadAction<string>) {
            state.generate = { ...initialGenerate, status: 'error', error: action.payload };
        },
        /**
         * Сменился режим вариантов, поставщик или подставленный номер счёта:
         * готовый отчёт и ошибка прежней проверки устарели. Идущее формирование
         * не трогаем.
         */
        generateStale(state: SupplyReportState) {
            if (state.generate.status === 'done' || state.generate.status === 'error') {
                state.generate = initialGenerate;
            }
        },
        /**
         * Приложение открыто заново (setAppData-слушатель) — всё заново, кроме
         * формата: он выбор менеджера. По ⟳ та же сделка (`keepDraft`) слепок
         * заново не читает, поэтому сохранённое в нём остаётся: без него форма
         * открылась бы пустой, а следующее сохранение стёрло бы его на сервере.
         */
        reset(state: SupplyReportState, action: PayloadAction<{ keepDraft: boolean } | undefined>) {
            const { format, draft, savedDraft } = state;
            const kept = action.payload?.keepDraft ? { draft, savedDraft, touched: supplyDraftTouched(draft) } : {};
            return { ...initialState, format, ...kept };
        },
    },
    extraReducers: builder => {
        // блок другого периода отдела сервиса открывается со своими значениями и файлами
        builder.addCase(serviceOfferActions.periodOpened, state => ({ ...initialState, format: state.format }));
    },
});

export const supplyReportActions = supplyReportSlice.actions;
export const supplyReportReducer = supplyReportSlice.reducer;
