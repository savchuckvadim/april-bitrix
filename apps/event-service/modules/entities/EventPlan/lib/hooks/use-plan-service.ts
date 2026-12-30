import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { eventActions } from '@/modules/processes/event';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import {
    EV_PLAN_SERVICE_PROP,
    type EditablePlanProp,
} from '../../type/event-plan-service-type';
import { eventPlanServiceActions } from '../../model/EventPlanServiceSlice';
import { changePlanProp } from '../../model/EventPlanServiceThunk';

type RequiredPlanProp = EV_PLAN_SERVICE_PROP.NAME | EV_PLAN_SERVICE_PROP.DATE;

/** План следующего события: данные карточки и действия с ней. */
export const usePlanService = () => {
    const dispatch = useAppDispatch();
    const plan = useAppSelector(state => state.eventPlanService);
    const menuType = useAppSelector(state => state.eventItemMenu.type);
    const errors = useAppSelector(state => state.event.errors.current);

    const changePlan = (prop: EditablePlanProp, value: string): void => {
        dispatch(changePlanProp(prop, value));
    };

    const clearError = (code: RequiredPlanProp) => {
        if (!errors[code]) return;
        dispatch(eventActions.setError({ code, value: '' }));
    };

    return {
        plan,
        /** Событие не состоялось: переносим дату, остальное не спрашиваем. */
        isPostponing:
            menuType === EventItemResultType.NORESULT ||
            menuType === EventItemResultType.EXPIRED,
        nameError: errors[EV_PLAN_SERVICE_PROP.NAME],
        dateError: errors[EV_PLAN_SERVICE_PROP.DATE],
        changePlan,
        clearNameError: () => clearError(EV_PLAN_SERVICE_PROP.NAME),
        clearDateError: () => clearError(EV_PLAN_SERVICE_PROP.DATE),
        toggleActive: () => dispatch(eventPlanServiceActions.setIsActive()),
    };
};
