import { EV_PLAN_SERVICE_PROP } from '../../type/event-plan-service-type';
import { isTimeChange, toPlanDate, withDay } from '../plan-date';
import { usePlanService } from './use-plan-service';

/**
 * Дата и время плана. На щелчок по уже выбранному дню календарь отвечает
 * сегодняшним, и срок молча переехал бы. Поэтому день берём из `pickDay` — его
 * зовёт только настоящий выбор, — а из `pickDateTime` — одно время.
 */
export const usePlanDate = () => {
    const { plan, dateError, clearDateError, changePlan } = usePlanService();
    const date = plan[EV_PLAN_SERVICE_PROP.DATE];

    const change = (value: string) => {
        clearDateError();
        changePlan(EV_PLAN_SERVICE_PROP.DATE, value);
    };

    return {
        date,
        error: dateError,
        clearError: clearDateError,
        pickDay: (day: string) => change(withDay(date, day)),
        pickDateTime: (picked: string) => {
            if (isTimeChange(date, picked)) change(toPlanDate(picked));
        },
    };
};
