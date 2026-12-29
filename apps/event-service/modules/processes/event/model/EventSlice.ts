import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { EV_PLAN_SERVICE_PROP } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { EV_CONTACT_PROP } from '@/modules/entities/EventContact/type/event-contact-type';
import { EV_DEAL_PROP } from '@/modules/entities/EventDeal/type/event-deal-type';
import { ROUTE_EVENT } from '@/modules/processes/routes/types/router-type';

/** Подписи под незаполненными полями; пустая строка — ошибки нет. */
export interface EventErrors {
    [EV_REPORT_PROP.COMMENT]: string;
    [EV_PLAN_SERVICE_PROP.NAME]: string;
    [EV_CONTACT_PROP.NAME]: string;
    [EV_CONTACT_PROP.PHONE]: string;
    [EV_CONTACT_PROP.EMAIL]: string;
    [EV_CONTACT_PROP.POST]: string;
    [EV_DEAL_PROP.CONTRACT_START]: string;
    [EV_DEAL_PROP.CONTRACT_END]: string;
}

export type ErrorsCode = keyof EventErrors;

export const getEmptyErrors = (): EventErrors => ({
    [EV_REPORT_PROP.COMMENT]: '',
    [EV_PLAN_SERVICE_PROP.NAME]: '',
    [EV_CONTACT_PROP.NAME]: '',
    [EV_CONTACT_PROP.PHONE]: '',
    [EV_CONTACT_PROP.EMAIL]: '',
    [EV_CONTACT_PROP.POST]: '',
    [EV_DEAL_PROP.CONTRACT_START]: '',
    [EV_DEAL_PROP.CONTRACT_END]: '',
});

export const hasErrors = (errors: EventErrors): boolean =>
    Object.values(errors).some(Boolean);

export interface EventState {
    currentPage: ROUTE_EVENT;
    errors: { isError: boolean; current: EventErrors };
}

const initialState: EventState = {
    currentPage: ROUTE_EVENT.LIST,
    errors: { isError: false, current: getEmptyErrors() },
};

const eventSlice = createSlice({
    name: 'event',
    initialState,
    reducers: {
        setCurrentPage: (
            state,
            action: PayloadAction<{ page: ROUTE_EVENT }>,
        ) => {
            state.currentPage = action.payload.page;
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
    },
});

export const eventReducer = eventSlice.reducer;
export const eventActions = eventSlice.actions;
