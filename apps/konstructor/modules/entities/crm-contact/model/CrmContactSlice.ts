import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CrmContact } from '@workspace/crm-contacts';
import type { CrmContactScope, CrmContactStatus } from './types';

export interface CrmContactState {
    status: CrmContactStatus;
    error: string | null;
    /** Контакты сделки и компании без дублей: сначала сделки. */
    items: CrmContact[];
    /** Для какой пары сделка и компания загружено. */
    loadedFor: CrmContactScope | null;
    /** Сколько контактов привязано, но не прочитано: у пользователя нет прав. */
    hidden: number;
    /** Контакты, которые сейчас сохраняются. */
    savingIds: number[];
    /** Идёт создание контакта. */
    creating: boolean;
    /** Ошибка формы контакта (окно создания и правки). */
    formError: string | null;
    /** Сообщение над списком: отказ при правке в таблице, частичное создание. */
    notice: string | null;
    /** Отказы сохранения по контакту: на каждый отказ растёт, таблица пересоздаёт поля этой строки. */
    failedSaves: Record<number, number>;
}

const initialState: CrmContactState = {
    status: 'idle',
    error: null,
    items: [],
    loadedFor: null,
    hidden: 0,
    savingIds: [],
    creating: false,
    formError: null,
    notice: null,
    failedSaves: {},
};

export const crmContactSlice = createSlice({
    name: 'crmContact',
    initialState,
    reducers: {
        /** Новая сделка или «Обновить»: контакты читаются заново. */
        reset: () => initialState,
        loading(state: CrmContactState) {
            state.status = 'loading';
            state.error = null;
        },
        loaded(
            state: CrmContactState,
            action: PayloadAction<{ items: CrmContact[]; scope: CrmContactScope; hidden: number }>,
        ) {
            state.status = 'ready';
            state.error = null;
            state.items = action.payload.items;
            state.loadedFor = action.payload.scope;
            state.hidden = action.payload.hidden;
        },
        failed(state: CrmContactState, action: PayloadAction<string>) {
            state.status = 'error';
            state.error = action.payload;
        },
        /** Новый или обновлённый контакт: заменяет запись с тем же id или встаёт в начало. */
        upsert(state: CrmContactState, action: PayloadAction<CrmContact>) {
            const index = state.items.findIndex(item => item.id === action.payload.id);
            if (index >= 0) state.items[index] = action.payload;
            else state.items.unshift(action.payload);
        },
        savingStarted(state: CrmContactState, action: PayloadAction<number>) {
            if (!state.savingIds.includes(action.payload)) state.savingIds.push(action.payload);
        },
        savingFinished(state: CrmContactState, action: PayloadAction<number>) {
            state.savingIds = state.savingIds.filter(id => id !== action.payload);
        },
        creatingChanged(state: CrmContactState, action: PayloadAction<boolean>) {
            state.creating = action.payload;
        },
        setFormError(state: CrmContactState, action: PayloadAction<string | null>) {
            state.formError = action.payload;
        },
        setNotice(state: CrmContactState, action: PayloadAction<string | null>) {
            state.notice = action.payload;
        },
        /** Отказ сохранения правки в ячейке: поля строки вернутся к значениям контакта. */
        saveRejected(state: CrmContactState, action: PayloadAction<number>) {
            state.failedSaves[action.payload] = (state.failedSaves[action.payload] ?? 0) + 1;
        },
    },
});

export const crmContactActions = crmContactSlice.actions;
export const crmContactReducer = crmContactSlice.reducer;
