import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';

/** Что сделали за событие: отметить можно любой его вид. */
export type ServiceResultsState = Record<EV_SERVICE_PLAN_CODE, boolean>;

type ResultAction = PayloadAction<{ prop: EV_SERVICE_PLAN_CODE }>;

/** Отмечен один вид события или ни одного. */
const markOnly = (done?: EV_SERVICE_PLAN_CODE): ServiceResultsState =>
    Object.fromEntries(
        Object.values(EV_SERVICE_PLAN_CODE).map(code => [code, code === done]),
    ) as ServiceResultsState;

const serviceResultsSlice = createSlice({
    name: 'serviceResults',
    initialState: markOnly(),
    reducers: {
        setInit: (_state: ServiceResultsState, action: ResultAction) =>
            markOnly(action.payload.prop),

        setProp: (state: ServiceResultsState, action: ResultAction) => {
            const { prop } = action.payload;
            state[prop] = !state[prop];
        },

        clean: () => markOnly(),
    },
});

export const serviceResultsReducer = serviceResultsSlice.reducer;
export const serviceResultsActions = serviceResultsSlice.actions;
