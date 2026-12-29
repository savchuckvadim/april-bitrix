import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { setPlanCommunication } from '@/modules/features/Communication/model/EventCommunicationThunk';
import {
    EV_PLAN_SERVICE_PROP,
    type EditablePlanProp,
} from '../type/event-plan-service-type';
import { eventPlanServiceActions } from './EventPlanServiceSlice';

/** Поле плана изменили; новый вид события меняет и обычную для него связь. */
export const changePlanProp =
    (prop: EditablePlanProp, value: string) =>
    (dispatch: AppDispatch, getState: AppGetState) => {
        dispatch(eventPlanServiceActions.setPlanProp({ name: prop, value }));
        if (prop !== EV_PLAN_SERVICE_PROP.TYPE) return;

        const { current } =
            getState().eventPlanService[EV_PLAN_SERVICE_PROP.TYPE];
        dispatch(setPlanCommunication(current.code));
    };
