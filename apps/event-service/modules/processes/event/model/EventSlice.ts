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
    /**
     * Номер отправки, один на открытую форму: по нему бэк узнаёт повтор, если
     * первый отчёт дошёл, а ответ потерялся. Пусто — ещё не отправляли.
     */
    operationId: string;
}

const initialState: EventState = {
    currentPage: ROUTE_EVENT.LIST,
    errors: { isError: false, current: getEmptyErrors() },
    isSending: false,
    sendError: '',
    operationId: '',
};

const eventSlice = createSlice({
    name: 'event',
    initialState,
    reducers: {
        /** На новой странице прежние ошибки и номер отправки уже ни к чему. */
        setCurrentPage: (
            state: EventState,
            action: PayloadAction<{ page: ROUTE_EVENT }>,
        ) => {
            state.currentPage = action.payload.page;
            state.errors = { isError: false, current: getEmptyErrors() };
            state.sendError = '';
            state.operationId = '';
        },
        setErrors: (state: EventState, action: PayloadAction<EventErrors>) => {
            state.errors = {
                isError: hasErrors(action.payload),
                current: action.payload,
            };
        },
        setError: (
            state: EventState,
            action: PayloadAction<{ code: ErrorsCode; value: string }>,
        ) => {
            state.errors.current[action.payload.code] = action.payload.value;
            state.errors.isError = hasErrors(state.errors.current);
        },
        startSending: (
            state: EventState,
            action: PayloadAction<{ operationId: string }>,
        ) => {
            state.isSending = true;
            state.sendError = '';
            state.operationId = action.payload.operationId;
        },
        finishSending: (
            state: EventState,
            action: PayloadAction<{ error: string }>,
        ) => {
            state.isSending = false;
            state.sendError = action.payload.error;
        },
    },
});

export const eventReducer = eventSlice.reducer;
export const eventActions = eventSlice.actions;
