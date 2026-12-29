import {
    EV_SERVICE_PLAN_CODE,
    EV_SERVICE_PLAN_NAME,
    type EventPlanServiceCall,
} from '../type/event-plan-service-type';

type ServicePlanKey = keyof typeof EV_SERVICE_PLAN_CODE;

/** Виды событий формы; `id` — номер по порядку с единицы, он уходит в отчёт. */
export const createPlanItems = (): EventPlanServiceCall[] =>
    (Object.keys(EV_SERVICE_PLAN_CODE) as ServicePlanKey[]).map(
        (key, index) => ({
            id: index + 1,
            code: EV_SERVICE_PLAN_CODE[key],
            name: EV_SERVICE_PLAN_NAME[key],
        }),
    );
