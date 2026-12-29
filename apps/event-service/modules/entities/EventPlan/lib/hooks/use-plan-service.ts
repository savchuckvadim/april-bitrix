import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { eventActions } from '@/modules/processes/event';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { EV_PLAN_SERVICE_PROP } from '../../type/event-plan-service-type';
import { eventPlanServiceActions } from '../../model/EventPlanServiceSlice';
import { changePlanEventType } from '../../model/EventPlanServiceThunk';

/** План следующего события: данные карточки и действия с ней. */
export const usePlanService = () => {
    const dispatch = useAppDispatch();
    const plan = useAppSelector(state => state.eventPlanService);
    const menuType = useAppSelector(state => state.eventItemMenu.type);
    const errors = useAppSelector(state => state.event.errors.current);

    const changePlan = (prop: EV_PLAN_SERVICE_PROP, value: string): void => {
        dispatch(changePlanEventType(prop, value));
    };

    const clearNameError = () => {
        if (!errors[EV_PLAN_SERVICE_PROP.NAME]) return;
        dispatch(
            eventActions.setError({
                code: EV_PLAN_SERVICE_PROP.NAME,
                value: '',
            }),
        );
    };

    return {
        plan,
        /** Событие не состоялось: переносим дату, остальное не спрашиваем. */
        isPostponing:
            menuType === EventItemResultType.NORESULT ||
            menuType === EventItemResultType.EXPIRED,
        nameError: errors[EV_PLAN_SERVICE_PROP.NAME],
        changePlan,
        clearNameError,
        toggleActive: () => dispatch(eventPlanServiceActions.setIsActive()),
    };
};
