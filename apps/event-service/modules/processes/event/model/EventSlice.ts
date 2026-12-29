import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { ROUTE_EVENT } from '@/modules/processes/routes/types/router-type';
import {
    ErrorsCode,
    EventErrors,
    getEmptyErrors,
    hasErrors,
} from '../lib/event-errors';

export interface EventState {
    currentPage: ROUTE_EVENT;
    errors: { isError: boolean; current: EventErrors };
    /** Отчёт уже уходит: второе нажатие не должно отправить ещё один. */
    isSending: boolean;
    /** Почему отчёт не ушёл; пустая строка — ошибки нет. */
    sendError: string;
}

const initialState: EventState = {
    currentPage: ROUTE_EVENT.LIST,
    errors: { isError: false, current: getEmptyErrors() },
    isSending: false,
    sendError: '',
};

const eventSlice = createSlice({
    name: 'event',
    initialState,
    reducers: {
        /** На новой странице прежние ошибки уже ни к чему не относятся. */
        setCurrentPage: (
            state,
            action: PayloadAction<{ page: ROUTE_EVENT }>,
        ) => {
            state.currentPage = action.payload.page;
            state.errors = { isError: false, current: getEmptyErrors() };
            state.sendError = '';
        },
        setErrors: (state, action: PayloadAction<EventErrors>) => {
            state.errors = {
                isError: hasErrors(action.payload),
                current: action.payload,
            };
        },
        setError: (
            state,
            action: PayloadAction<{ code: ErrorsCode; value: string }>,
        ) => {
            state.errors.current[action.payload.code] = action.payload.value;
            state.errors.isError = hasErrors(state.errors.current);
        },
        startSending: state => {
            state.isSending = true;
            state.sendError = '';
        },
        finishSending: (state, action: PayloadAction<{ error: string }>) => {
            state.isSending = false;
            state.sendError = action.payload.error;
        },
    },
});

export const eventReducer = eventSlice.reducer;
export const eventActions = eventSlice.actions;
