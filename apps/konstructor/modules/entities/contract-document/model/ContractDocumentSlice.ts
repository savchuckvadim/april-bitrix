import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
// прямым путём: баррель тянет thunk'и
import { serviceOfferActions } from '../../service-offer/model/ServiceOfferSlice';
import { setContractFormMonths } from '../lib/contract-quantity-field.util';
import type { ContractFormField, ContractSpecificationItem, ContractTemplateCapabilities } from './dto';
import {
    initialContractGenerate,
    initialContractUnitState,
    type ContractDealFieldValues,
    type ContractFormStatus,
    type ContractGenerateResult,
    type ContractTemplateCheck,
    type ContractUnitState,
} from './types';

export interface ContractDocumentState {
    /** Форма с бэка (общая часть + спецификация) */
    formStatus: ContractFormStatus;
    formError: string | null;
    /**
     * Редакция сборки, по которой запрошены формы: растёт, когда они устарели.
     * По её смене открытый экран договора перечитывает формы, а ответ на запрос
     * прежней редакции отбрасывается.
     */
    formRevision: number;
    contractForm: ContractFormField[];
    /** Спецификация — менеджер правит значения строк */
    specification: ContractSpecificationItem[];
    /** Поля сделки Bitrix по pbx-коду; дефолты из сделки подставлены один раз */
    dealFields: ContractDealFieldValues;
    dealFieldsInitialized: boolean;
    /**
     * Значения полей, которых у открытого периода на портале нет (у смарта
     * следующего периода полей меньше, чем у сделки): живут в слепке, код → значение
     */
    keptFields: ContractDealFieldValues;
    /** Поле, которое сейчас пишется в Bitrix */
    savingField: string | null;
    saveError: string | null;
    /** Номер договора: поля в pbx-каноне нет — живёт на экране и уходит в payload */
    contractNumber: string;
    generate: ContractGenerateResult;
    /**
     * Договорные единицы (договор на каждый вариант комплекта, когда варианты
     * продаются вместе) по ключу единицы. Пусто, пока единиц нет: тогда экран
     * работает по полям выше.
     */
    units: Record<string, ContractUnitState>;
    /** Что печатают шаблоны договоров экрана, по ключу шаблона (contractTemplateKey) */
    templates: Record<string, ContractTemplateCheck>;
}

const initialState: ContractDocumentState = {
    formStatus: 'idle',
    formError: null,
    formRevision: 0,
    contractForm: [],
    specification: [],
    dealFields: {},
    dealFieldsInitialized: false,
    keptFields: {},
    savingField: null,
    saveError: null,
    contractNumber: '',
    generate: initialContractGenerate(),
    units: {},
    templates: {},
};

/** Формирование закончилось успехом или ошибкой: результат можно сбросить. */
const isSettledGenerate = (generate: ContractGenerateResult): boolean =>
    generate.status === 'done' || generate.status === 'error';

/** Форма со спецификацией: у живого договора и у каждой единицы она устроена одинаково. */
type SpecificationForm = Pick<ContractUnitState, 'formStatus' | 'formError' | 'contractForm' | 'specification'>;

/**
 * Запрос формы ушёл. Форма устарела или её ещё не было (`idle`): строки прежней
 * сборки убираются сразу, после сбоя они попали бы в договор с новыми товарами.
 * Повтор по той же сборке строки и правки менеджера сохраняет.
 */
const startForm = (form: SpecificationForm): void => {
    if (form.formStatus === 'idle') {
        form.contractForm = [];
        form.specification = [];
    }
    form.formStatus = 'loading';
    form.formError = null;
};

/** Состояние единицы; первое обращение заводит её с пустыми значениями. */
const unitOf = (state: ContractDocumentState, key: string): ContractUnitState => {
    const existing = state.units[key];
    if (existing) return existing;
    const created = initialContractUnitState();
    state.units[key] = created;
    return created;
};

export const contractDocumentSlice = createSlice({
    name: 'contractDocument',
    initialState,
    reducers: {
        formLoading(state: ContractDocumentState) {
            startForm(state);
        },
        formLoaded(
            state: ContractDocumentState,
            action: PayloadAction<{ contractForm: ContractFormField[]; specification: ContractSpecificationItem[] }>,
        ) {
            state.contractForm = action.payload.contractForm;
            state.specification = action.payload.specification;
            state.formStatus = 'ready';
        },
        /**
         * Сборка или тип клиента изменились: формы устарели (живая и всех единиц),
         * и ответы на уже отправленные запросы тоже. Открытый экран договора
         * перечитает их сам (`formRevision`), закрытый запросит на следующем входе.
         */
        formStale(state: ContractDocumentState) {
            const forms: SpecificationForm[] = [state, ...Object.values(state.units)];
            if (forms.every(form => form.formStatus === 'idle')) return;
            for (const form of forms) form.formStatus = 'idle';
            state.formRevision += 1;
        },
        formFailed(state: ContractDocumentState, action: PayloadAction<string>) {
            state.formStatus = 'error';
            state.formError = action.payload;
        },
        setSpecificationValue(state: ContractDocumentState, action: PayloadAction<{ code: string; value: string }>) {
            const item = state.specification.find(entry => entry.code === action.payload.code);
            if (item) item.value = action.payload.value;
        },
        setDealFieldsDefaults(state: ContractDocumentState, action: PayloadAction<ContractDealFieldValues>) {
            state.dealFields = action.payload;
            state.dealFieldsInitialized = true;
        },
        setDealField(state: ContractDocumentState, action: PayloadAction<{ code: string; value: string }>) {
            state.dealFields[action.payload.code] = action.payload.value;
        },
        /** Поля нет на портале: значение остаётся в слепке сделки */
        fieldKept(state: ContractDocumentState, action: PayloadAction<{ code: string; value: string }>) {
            const { code, value } = action.payload;
            if (value) state.keptFields[code] = value;
            else delete state.keptFields[code];
        },
        /** Слепок разложен: его значения заменяют прежние и встают в пустые поля экрана */
        keptFieldsRestored(state: ContractDocumentState, action: PayloadAction<ContractDealFieldValues>) {
            state.keptFields = action.payload;
            for (const [code, value] of Object.entries(action.payload)) {
                if (code in state.dealFields && !state.dealFields[code]) state.dealFields[code] = value;
            }
        },
        savingField(state: ContractDocumentState, action: PayloadAction<string | null>) {
            state.savingField = action.payload;
            if (action.payload) state.saveError = null;
        },
        saveFailed(state: ContractDocumentState, action: PayloadAction<string>) {
            state.savingField = null;
            state.saveError = action.payload;
        },
        /**
         * Срок договора в месяцах, правка в окне подтверждения: поле формы
         * «Количество месяцев действия договора» у живого договора и всех единиц.
         * Срок один на экран, как и даты договора. Поля в форме нет — ничего не меняется.
         */
        contractMonthsSet(state: ContractDocumentState, action: PayloadAction<string>) {
            setContractFormMonths(state.contractForm, action.payload);
            for (const unit of Object.values(state.units)) setContractFormMonths(unit.contractForm, action.payload);
        },
        setContractNumber(state: ContractDocumentState, action: PayloadAction<string>) {
            state.contractNumber = action.payload;
        },
        generateStarted(state: ContractDocumentState) {
            state.generate = { ...initialContractGenerate(), status: 'generating' };
        },
        generateDone(
            state: ContractDocumentState,
            action: PayloadAction<{ link: string; documentName: string; savedToDisk: boolean }>,
        ) {
            state.generate = { ...initialContractGenerate(), status: 'done', ...action.payload };
        },
        generateFailed(state: ContractDocumentState, action: PayloadAction<string>) {
            state.generate = { ...initialContractGenerate(), status: 'error', error: action.payload };
        },
        /**
         * Режим вариантов сменился: готовые результаты формирования (живого
         * договора и единиц) и ошибки прежних проверок устарели. Идущее
         * формирование не трогаем.
         */
        generateStale(state: ContractDocumentState) {
            if (isSettledGenerate(state.generate)) state.generate = initialContractGenerate();
            for (const unit of Object.values(state.units)) {
                if (isSettledGenerate(unit.generate)) unit.generate = initialContractGenerate();
            }
        },
        /**
         * Оставить состояние только у единиц, которые ещё есть среди участников
         * документов: вышедшие из сделки варианты не копят номера и спецификации.
         */
        unitsRetained(state: ContractDocumentState, action: PayloadAction<string[]>) {
            const keep = new Set(action.payload);
            for (const key of Object.keys(state.units)) {
                if (!keep.has(key)) delete state.units[key];
            }
        },
        unitFormLoading(state: ContractDocumentState, action: PayloadAction<{ key: string }>) {
            startForm(unitOf(state, action.payload.key));
        },
        unitFormLoaded(
            state: ContractDocumentState,
            action: PayloadAction<{
                key: string;
                contractForm: ContractFormField[];
                specification: ContractSpecificationItem[];
            }>,
        ) {
            const unit = unitOf(state, action.payload.key);
            unit.contractForm = action.payload.contractForm;
            unit.specification = action.payload.specification;
            unit.formStatus = 'ready';
        },
        unitFormFailed(state: ContractDocumentState, action: PayloadAction<{ key: string; error: string }>) {
            const unit = unitOf(state, action.payload.key);
            unit.formStatus = 'error';
            unit.formError = action.payload.error;
        },
        unitSpecificationValue(
            state: ContractDocumentState,
            action: PayloadAction<{ key: string; code: string; value: string }>,
        ) {
            const item = state.units[action.payload.key]?.specification.find(
                entry => entry.code === action.payload.code,
            );
            if (item) item.value = action.payload.value;
        },
        unitContractNumber(state: ContractDocumentState, action: PayloadAction<{ key: string; value: string }>) {
            unitOf(state, action.payload.key).contractNumber = action.payload.value;
        },
        unitGenerateStarted(state: ContractDocumentState, action: PayloadAction<{ key: string }>) {
            unitOf(state, action.payload.key).generate = { ...initialContractGenerate(), status: 'generating' };
        },
        unitGenerateDone(
            state: ContractDocumentState,
            action: PayloadAction<{ key: string; link: string; documentName: string; savedToDisk: boolean }>,
        ) {
            const { key, ...result } = action.payload;
            unitOf(state, key).generate = { ...initialContractGenerate(), status: 'done', ...result };
        },
        unitGenerateFailed(state: ContractDocumentState, action: PayloadAction<{ key: string; error: string }>) {
            unitOf(state, action.payload.key).generate = {
                ...initialContractGenerate(),
                status: 'error',
                error: action.payload.error,
            };
        },
        /** Шаблон спрошен. Прежний ответ остаётся на месте до нового, чтобы экран не мигал. */
        templateChecking(state: ContractDocumentState, action: PayloadAction<{ key: string }>) {
            const { key } = action.payload;
            if (state.templates[key]?.status === 'ready') return;
            state.templates[key] = {
                status: 'loading',
                supportsSpecifications: null,
                supportsGarants: null,
                error: null,
            };
        },
        templateChecked(
            state: ContractDocumentState,
            action: PayloadAction<
                { key: string } & Pick<ContractTemplateCapabilities, 'supportsSpecifications' | 'supportsGarants'>
            >,
        ) {
            const { key, supportsSpecifications, supportsGarants } = action.payload;
            state.templates[key] = { status: 'ready', supportsSpecifications, supportsGarants, error: null };
        },
        /** Спросить не удалось. Прежний ответ вернее догадки, поэтому он остаётся. */
        templateCheckFailed(state: ContractDocumentState, action: PayloadAction<{ key: string; error: string }>) {
            const { key, error } = action.payload;
            if (state.templates[key]?.status === 'ready') return;
            state.templates[key] = { status: 'error', supportsSpecifications: null, supportsGarants: null, error };
        },
        /**
         * Новая сделка в плейсменте (setAppData-слушатель) — всё заново, единицы тоже.
         * Редакция новая: ответ на запрос прежней сделки сюда не попадёт.
         */
        reset(state: ContractDocumentState, action: PayloadAction<{ keepDraft: boolean } | undefined>) {
            // по ⟳ слепок заново не читается: значения, которые живут только в нём, остаются
            const keptFields = action.payload?.keepDraft ? state.keptFields : {};
            return { ...initialState, keptFields, formRevision: state.formRevision + 1 };
        },
    },
    extraReducers: builder => {
        // поля, номер и готовый договор другого периода отдела сервиса сюда не переходят
        builder.addCase(serviceOfferActions.periodOpened, state => ({
            ...initialState,
            formRevision: state.formRevision + 1,
        }));
    },
});

export const contractDocumentActions = contractDocumentSlice.actions;
export const contractDocumentReducer = contractDocumentSlice.reducer;
