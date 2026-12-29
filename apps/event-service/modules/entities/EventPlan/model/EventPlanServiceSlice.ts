import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { getInitialPlanDate, isFarDate } from '../lib/plan-date';
import { createPlanItems } from '../lib/plan-items';
import {
    EV_PLAN_SERVICE_PROP,
    type EditablePlanProp,
    type EventPlanServiceCall,
} from '../type/event-plan-service-type';

const { TYPE, NAME, DATE, IS_ACTIVE, IS_EXPIRED } = EV_PLAN_SERVICE_PROP;

export interface EventPlanServiceState {
    [EV_PLAN_SERVICE_PROP.TYPE]: {
        items: EventPlanServiceCall[];
        current: EventPlanServiceCall;
        isChanged: boolean;
    };
    [EV_PLAN_SERVICE_PROP.NAME]: string;
    [EV_PLAN_SERVICE_PROP.DATE]: string;
    [EV_PLAN_SERVICE_PROP.IS_ACTIVE]: boolean;
    /** Срок дальше четырёх месяцев: в отчёте это отдельный признак. */
    [EV_PLAN_SERVICE_PROP.IS_EXPIRED]: boolean;
}

const getInitialState = (): EventPlanServiceState => {
    const items = createPlanItems();
    return {
        [TYPE]: { items, current: items[0], isChanged: false },
        [NAME]: '',
        [DATE]: getInitialPlanDate(),
        [IS_ACTIVE]: true,
        [IS_EXPIRED]: false,
    };
};

const eventPlanServiceSlice = createSlice({
    name: 'eventPlanService',
    initialState: getInitialState,
    reducers: {
        setPlanProp: (
            state: EventPlanServiceState,
            action: PayloadAction<{ name: EditablePlanProp; value: string }>,
        ) => {
            const { name, value } = action.payload;

            switch (name) {
                case TYPE: {
                    const { items, current } = state[TYPE];
                    state[TYPE].current =
                        items.find(({ id }) => id === Number(value)) ?? current;
                    break;
                }
                case NAME:
                    state[NAME] = value;
                    break;
                case DATE:
                    state[DATE] = value;
                    state[IS_EXPIRED] = isFarDate(value);
                    break;
            }
        },

        setIsActive: (state: EventPlanServiceState) => {
            state[IS_ACTIVE] = !state[IS_ACTIVE];
        },

        clean: getInitialState,
    },
});

export const eventPlanServiceReducer = eventPlanServiceSlice.reducer;
export const eventPlanServiceActions = eventPlanServiceSlice.actions;
