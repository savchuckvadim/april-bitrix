import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { appActions } from '@/modules/app/model/AppSlice';
import {
    addressMap,
    RQ_TYPE,
    type AddressRqItem,
    type AddressTypeId,
    type BankRqItem,
    type RqBundle,
    type RqItem,
    type RqRecord,
} from './types';
import { getResolvedType } from '../lib/rq-util';
import { filterFieldItems } from '../lib/field-items-util';
import { getCurrentRq, getCurrentRqByType } from '../lib/current-rq-util';
import type { RqPendingAddress } from '../lib/rq-lookup.util';

export interface BXRQState {
    rqs: RqBundle | null;
    /** Реквизиты текущего типа клиента и выбранный среди них. */
    current: {
        items: RqRecord[];
        item: RqRecord | null;
    };
    /** Черновики редактирования (модалки): база / адрес / банк. */
    creating: {
        base: RqRecord | null;
        address: AddressRqItem | null;
        bank: BankRqItem | null;
        simpleBankComment: string;
        /**
         * Юридический адрес, найденный по ИНН: пишется в адрес реквизита
         * сразу после сохранения основных полей.
         */
        lookupAddress: RqPendingAddress | null;
        /**
         * Черновик основных полей собирает сценарий без окна («Реквизиты по
         * ИНН»): окно правки показывается, только если сохранить не вышло.
         */
        baseInBackground: boolean;
    };
    /**
     * Шапка просит открыть правку ИНН (нажатие на ИНН): экран реквизитов
     * исполняет запрос, когда реквизиты загружены, и снимает его.
     */
    innEditRequested: boolean;
    settings: {
        isSimpleBankCommentMode: boolean;
    };
    errors: Record<string, string> | null;
    push: {
        reqired: string[];
        isUnderstanding: boolean;
    };
    isFetched: boolean;
    isLoading: boolean;
    isCreatingLoading: boolean;
    /** Коды полей, для которых сейчас считается падеж. */
    caseLoading: string[];
}

const initialState: BXRQState = {
    rqs: null,
    current: { items: [], item: null },
    creating: {
        base: null,
        address: null,
        bank: null,
        simpleBankComment: '',
        lookupAddress: null,
        baseInBackground: false,
    },
    innEditRequested: false,
    settings: { isSimpleBankCommentMode: true },
    errors: null,
    push: { reqired: [], isUnderstanding: false },
    isFetched: false,
    isLoading: false,
    isCreatingLoading: false,
    caseLoading: [],
};

/** Ошибка сохранения относится к окну, где её получили: новое окно начинает без неё. */
const dropSaveError = (state: BXRQState) => {
    if (!state.errors?.save) return;
    const rest = Object.entries(state.errors).filter(([code]) => code !== 'save');
    state.errors = rest.length > 0 ? Object.fromEntries(rest) : null;
};

/** Записать значение в поле черновика (селекты и файлы — не текстовый ввод). */
const setFieldValue = (fields: RqItem[], code: string, value: string): RqItem[] =>
    fields.map(field =>
        field.code === code && field.type !== 'select' && field.type !== 'file'
            ? { ...field, value }
            : field,
    );

/** Текущий реквизит записать обратно в current.items и rqs[type].items. */
const syncCurrentItem = (state: BXRQState, clientType: RQ_TYPE) => {
    const item = state.current.item;
    if (!item) return;
    state.current.items = state.current.items.map(rq =>
        rq.bx_id === item.bx_id ? item : rq,
    );
    if (state.rqs) {
        state.rqs[getResolvedType(clientType)].items = state.current.items;
    }
};

/**
 * Черновики привязаны к реквизиту, на котором их открыли. Текущий реквизит
 * сменился (тип клиента, выбор, слепок): чужой черновик не доживает до
 * сохранения, иначе адрес и банк записались бы в другой реквизит, а новый
 * реквизит ушёл бы с полями другого типа.
 */
const dropStaleDrafts = (
    state: BXRQState,
    previousId: number | undefined,
    type: RQ_TYPE | undefined,
) => {
    const nextId = state.current.item?.bx_id;
    if (previousId !== nextId) {
        state.creating.address = null;
        state.creating.bank = null;
    }
    const base = state.creating.base;
    if (!base) return;
    const isStale =
        base.bx_id > 0
            ? base.bx_id !== nextId
            : type !== undefined && base.type !== getResolvedType(type);
    if (isStale) {
        state.creating.base = null;
        state.creating.simpleBankComment = '';
        state.creating.lookupAddress = null;
        state.creating.baseInBackground = false;
    }
};

export const bxrqSlice = createSlice({
    name: 'bxrq',
    initialState,
    reducers: {
        setLoading(state: BXRQState, action: PayloadAction<boolean>) {
            state.isLoading = action.payload;
        },
        setFetched(
            state: BXRQState,
            action: PayloadAction<{ bxrq: RqBundle; currentRqId?: number }>,
        ) {
            const { bxrq, currentRqId } = action.payload;
            const current = currentRqId ? getCurrentRq(bxrq, currentRqId) : null;
            state.rqs = { ...bxrq, current: current ?? bxrq.current };
            state.isFetched = true;
            state.isLoading = false;
            state.errors = null;
        },
        setFetchedStatus(state: BXRQState, action: PayloadAction<boolean>) {
            state.isFetched = action.payload;
            state.isLoading = false;
        },
        setCreatingLoadingStatus(state: BXRQState, action: PayloadAction<boolean>) {
            state.isCreatingLoading = action.payload;
        },
        /** Тип клиента известен → реквизиты этого типа (или пустой default). */
        setCurrentRqItems(
            state: BXRQState,
            action: PayloadAction<{ clientType: RQ_TYPE; currentRqId?: number }>,
        ) {
            if (!state.rqs) return;
            const rqData = state.rqs[getResolvedType(action.payload.clientType)];
            if (!rqData) return;

            const isDefault =
                !rqData.items.length || rqData.items[0]?.bx_id === -1;
            const items = isDefault ? [rqData.default] : rqData.items;
            const wanted = action.payload.currentRqId
                ? getCurrentRqByType(items, action.payload.currentRqId)
                : null;

            const previousId = state.current.item?.bx_id;
            state.current.items = items;
            state.current.item = wanted ?? items[0] ?? rqData.default;
            dropStaleDrafts(state, previousId, action.payload.clientType);
        },
        setCurrentItem(state: BXRQState, action: PayloadAction<{ item: RqRecord }>) {
            const exists = state.current.items.some(
                item => item.bx_id === action.payload.item.bx_id,
            );
            const previousId = state.current.item?.bx_id;
            state.current.item = exists ? { ...action.payload.item } : state.current.item;
            dropStaleDrafts(state, previousId, state.current.item?.type);
        },

        /** Черновик правки текущего реквизита (или заполнения его шаблона). */
        initBaseCreating(
            state: BXRQState,
            action: PayloadAction<{ currentClientType: RQ_TYPE }>,
        ) {
            if (!state.current.item) return;
            const base = { ...state.current.item };
            base.fields = filterFieldItems(base.fields, action.payload.currentClientType);
            state.creating.base = base;
            state.creating.lookupAddress = null;
            state.creating.baseInBackground = false;
            dropSaveError(state);
        },
        /**
         * Черновик нового реквизита типа клиента из шаблона бэка, даже если у
         * компании уже есть реквизиты этого типа. `inBackground`: черновик
         * заполняет и сохраняет сценарий, окно правки не открывается.
         */
        startNewRecord(
            state: BXRQState,
            action: PayloadAction<{ clientType: RQ_TYPE; inBackground?: boolean }>,
        ) {
            const type = getResolvedType(action.payload.clientType);
            const group = state.rqs?.[type];
            if (!group) return;
            state.creating.base = {
                ...group.default,
                bx_id: -1,
                type,
                fields: filterFieldItems(group.default.fields, action.payload.clientType),
            };
            state.creating.simpleBankComment = '';
            state.creating.lookupAddress = null;
            state.creating.baseInBackground = Boolean(action.payload.inBackground);
            dropSaveError(state);
        },
        /** Черновик, собранный без окна, не сохранился: показываем его в окне вместе с ошибкой. */
        showBaseDraft(state: BXRQState) {
            state.creating.baseInBackground = false;
        },
        /**
         * Реквизит сохранён на бэке: новый встаёт в список вместо заготовки,
         * существующий заменяется; сохранённый становится текущим.
         */
        saveBaseCreating(
            state: BXRQState,
            action: PayloadAction<{
                item: RqRecord;
                clientType: RQ_TYPE;
            }>,
        ) {
            const { item, clientType } = action.payload;
            const exists = state.current.items.some(rq => rq.bx_id === item.bx_id);
            state.current.items = exists
                ? state.current.items.map(rq => (rq.bx_id === item.bx_id ? item : rq))
                : [...state.current.items.filter(rq => rq.bx_id > 0), item];
            state.current.item = item;
            if (state.rqs) {
                state.rqs[getResolvedType(clientType)].items = state.current.items;
            }
            state.creating.base = null;
            state.creating.simpleBankComment = '';
            state.creating.lookupAddress = null;
            state.creating.baseInBackground = false;
        },
        cancelBaseCreating(state: BXRQState) {
            state.creating.base = null;
            state.creating.simpleBankComment = '';
            state.creating.lookupAddress = null;
            state.creating.baseInBackground = false;
            dropSaveError(state);
        },
        /** Адрес, найденный по ИНН, ждёт сохранения реквизита; null снимает его. */
        setLookupAddress(state: BXRQState, action: PayloadAction<{ value: RqPendingAddress | null }>) {
            state.creating.lookupAddress = action.payload.value;
        },
        /** Адрес записан на бэке без окна (найденный по ИНН): встаёт в текущий реквизит. */
        saveAddressDirect(
            state: BXRQState,
            action: PayloadAction<{ address: AddressRqItem; clientType: RQ_TYPE }>,
        ) {
            const { address, clientType } = action.payload;
            if (!state.current.item) return;
            state.current.item.address.items = state.current.item.address.items.map(item =>
                item.type_id === address.type_id ? address : item,
            );
            syncCurrentItem(state, clientType);
        },
        /** Найденный адрес не записался: показываем окно адреса с этими значениями. */
        openAddressDraft(state: BXRQState, action: PayloadAction<{ address: AddressRqItem }>) {
            state.creating.address = action.payload.address;
        },
        setSimpleBankCommentMode(
            state: BXRQState,
            action: PayloadAction<{ enabled: boolean }>,
        ) {
            state.settings.isSimpleBankCommentMode = action.payload.enabled;
        },
        setSimpleBankComment(state: BXRQState, action: PayloadAction<{ value: string }>) {
            state.creating.simpleBankComment = action.payload.value;
        },

        initAddressCreating(
            state: BXRQState,
            action: PayloadAction<{ typeId: AddressTypeId }>,
        ) {
            const found = state.current.item?.address.items.find(
                address => address.type_id === action.payload.typeId,
            );
            if (found) state.creating.address = { ...found };
            dropSaveError(state);
        },
        /** Черновик адреса типа typeId из другого адреса реквизита. */
        initCopyAddressCreating(
            state: BXRQState,
            action: PayloadAction<{ typeId: AddressTypeId }>,
        ) {
            const source = state.current.item?.address.items.find(
                address => address.type_id !== action.payload.typeId,
            );
            if (source) {
                state.creating.address = {
                    ...source,
                    type_id: action.payload.typeId,
                    name_type: addressMap[action.payload.typeId].name_type,
                };
            }
        },
        saveAddressCreating(
            state: BXRQState,
            action: PayloadAction<{ typeId: AddressTypeId; clientType: RQ_TYPE }>,
        ) {
            const draft = state.creating.address;
            if (!state.current.item || !draft) return;
            state.current.item.address.items = state.current.item.address.items.map(
                address => (address.type_id === action.payload.typeId ? draft : address),
            );
            syncCurrentItem(state, action.payload.clientType);
            state.creating.address = null;
        },
        cancelAddressCreating(state: BXRQState) {
            state.creating.address = null;
            dropSaveError(state);
        },

        initBankCreating(state: BXRQState) {
            const bank = state.current.item?.bank;
            const current = bank?.items[0] ?? bank?.current;
            if (current) state.creating.bank = { ...current };
        },
        saveBankCreating(
            state: BXRQState,
            action: PayloadAction<{ bankId: number; clientType: RQ_TYPE }>,
        ) {
            if (!state.creating.bank || !state.current.item) return;
            const updatedBank: BankRqItem = {
                ...state.creating.bank,
                id: action.payload.bankId,
            };
            state.current.item.bank = {
                items: [updatedBank],
                current: updatedBank,
                fields: updatedBank.fields,
            };
            syncCurrentItem(state, action.payload.clientType);
            state.creating.bank = null;
        },
        cancelBankCreating(state: BXRQState) {
            state.creating.bank = null;
            dropSaveError(state);
        },

        setBaseProp(state: BXRQState, action: PayloadAction<{ code: string; value: string }>) {
            if (state.creating.base) {
                state.creating.base.fields = setFieldValue(
                    state.creating.base.fields,
                    action.payload.code,
                    action.payload.value,
                );
            }
        },
        setAddressProp(
            state: BXRQState,
            action: PayloadAction<{ code: string; value: string }>,
        ) {
            if (state.creating.address) {
                state.creating.address.fields = setFieldValue(
                    state.creating.address.fields,
                    action.payload.code,
                    action.payload.value,
                );
            }
        },
        setBankProp(state: BXRQState, action: PayloadAction<{ code: string; value: string }>) {
            if (state.creating.bank) {
                state.creating.bank.fields = setFieldValue(
                    state.creating.bank.fields,
                    action.payload.code,
                    action.payload.value,
                );
            }
        },
        /** Переключить признак «поле в расчёте падежа». */
        setCaseLoading(state: BXRQState, action: PayloadAction<{ code: string }>) {
            const { code } = action.payload;
            state.caseLoading = state.caseLoading.includes(code)
                ? state.caseLoading.filter(item => item !== code)
                : [...state.caseLoading, code];
        },

        setError(state: BXRQState, action: PayloadAction<{ code: string; value: string }>) {
            state.errors = { ...(state.errors ?? {}), [action.payload.code]: action.payload.value };
        },
        cleanError(state: BXRQState, action: PayloadAction<{ code: string }>) {
            if (!state.errors) return;
            const { [action.payload.code]: _removed, ...rest } = state.errors;
            state.errors = Object.keys(rest).length > 0 ? rest : null;
        },
        cleanErrors(state: BXRQState) {
            state.errors = null;
        },
        setRequiredUnderstand(state: BXRQState, action: PayloadAction<{ status: boolean }>) {
            state.push.isUnderstanding = action.payload.status;
        },
        setRequired(state: BXRQState, action: PayloadAction<{ required: string[] }>) {
            state.push.reqired = action.payload.required;
        },
        /** Нажали на ИНН в шапке: правку откроет экран реквизитов. */
        requestInnEdit(state: BXRQState) {
            state.innEditRequested = true;
        },
        innEditRequestHandled(state: BXRQState) {
            state.innEditRequested = false;
        },
    },
    extraReducers: builder => {
        // другая сделка или компания: неисполненный запрос шапки к ней не относится
        // и не должен сам открыть правку при следующем заходе на «Реквизиты»
        builder.addCase(appActions.setAppData, (state: BXRQState) => {
            state.innEditRequested = false;
        });
    },
});

export const bxrqActions = bxrqSlice.actions;
export const bxrqReducer = bxrqSlice.reducer;
