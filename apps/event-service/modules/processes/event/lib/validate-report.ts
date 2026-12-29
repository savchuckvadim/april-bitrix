import type { RootState } from '@/modules/app/model/store';
import { EV_DEAL_PROP } from '@/modules/entities/EventDeal/type/event-deal-type';
import { EV_PLAN_SERVICE_PROP } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { EventErrors, getEmptyErrors } from './event-errors';

const REQUIRED_FIELD_TEXT = 'Не заполнено обязательное поле';

/** Очищенное поле даты отдаёт пустую строку. */
export const isFilledDate = (date: string): boolean =>
    Boolean(date) && !Number.isNaN(new Date(date).getTime());

/** Чего не хватает отчёту, чтобы его можно было отправить. */
export const validateReport = (state: RootState): EventErrors => {
    const { eventPlanService: plan, eventDeal: deal } = state;
    const errors = getEmptyErrors();

    if (!state.eventReport.report[EV_REPORT_PROP.COMMENT]) {
        errors[EV_REPORT_PROP.COMMENT] = 'Напишите комментарий';
    }

    if (plan[EV_PLAN_SERVICE_PROP.IS_ACTIVE]) {
        // При переносе название не спрашивают: остаётся прежнее событие.
        const isPostponing =
            state.eventItemMenu.type === EventItemResultType.NORESULT;
        if (!isPostponing && !plan[EV_PLAN_SERVICE_PROP.NAME]) {
            errors[EV_PLAN_SERVICE_PROP.NAME] = REQUIRED_FIELD_TEXT;
        }
        if (!isFilledDate(plan[EV_PLAN_SERVICE_PROP.DATE])) {
            errors[EV_PLAN_SERVICE_PROP.DATE] = REQUIRED_FIELD_TEXT;
        }
    }

    // Даты договора обязательны, только когда нашлась сделка.
    if (deal.isActive) {
        if (!deal[EV_DEAL_PROP.CONTRACT_START].current) {
            errors[EV_DEAL_PROP.CONTRACT_START] = REQUIRED_FIELD_TEXT;
        }
        if (!deal[EV_DEAL_PROP.CONTRACT_END].current) {
            errors[EV_DEAL_PROP.CONTRACT_END] = REQUIRED_FIELD_TEXT;
        }
    }

    return errors;
};
