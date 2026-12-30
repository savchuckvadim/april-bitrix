import { format } from 'date-fns';
import type { RootState } from '@/modules/app/model/store';
import type { Placement } from '@workspace/bx';
import type { CallingEventDto } from '@workspace/nest-event-service-api';
import { EV_CONTACT_TYPE } from '@/modules/entities/EventContact/type/event-contact-type';
import {
    EV_PLAN_SERVICE_PROP,
    EV_SERVICE_PLAN_CODE,
} from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { getTaskGroups } from '@/modules/entities/EventServiceTask/lib/task-groups';
import { getSpontaneousItems } from '@/modules/entities/ServiceResults/lib/spontaneous.util';
import { DUSER_ROLE } from '@/modules/features/Departament/type/department-type';
import { EV_TARGET } from '../types/ev-process-type';
import { isFilledDate } from './validate-report';

const DEADLINE_FORMAT = 'dd.MM.yyyy HH:mm:ss';

const getCommunication = (
    { type, initiative }: RootState['eventCommunication'],
    target: EV_TARGET,
) => ({
    type: type.current[target],
    initiative: initiative.current[target],
});

const getBx = (state: RootState) => {
    const { company, deal } = state.app.bitrix;

    return {
        // Та же группа, в которой форма ищет задачи: иначе новую задачу
        // бэк поставит без группы, и в списке её не будет.
        taskGroupId: getTaskGroups(state).calls,
        companyId: company && company.ID,
        dealId: deal && deal.ID,
    };
};

/**
 * Список контактов мог ещё не прийти или не загрузиться, а контакт задачи уже
 * известен. Бэку хватает номера: остальное он читает из Битрикса сам.
 */
const getContact = ({ contact }: RootState, type: EV_CONTACT_TYPE) => {
    const { current, awaitedId } = contact;
    return current[type] ?? (awaitedId ? { ID: awaitedId } : null);
};

const getPlan = (state: RootState, now: Date) => {
    const { eventPlanService: plan, department } = state;
    const date = plan[EV_PLAN_SERVICE_PROP.DATE];

    return {
        responsibility: department[DUSER_ROLE.RESPONSIBLE],
        createdBy: department[DUSER_ROLE.CREATED_BY],
        type: plan[EV_PLAN_SERVICE_PROP.TYPE],
        name: plan[EV_PLAN_SERVICE_PROP.NAME],
        // Пустая дата бывает только у выключенного плана, бэк её не читает.
        deadline: format(
            isFilledDate(date) ? new Date(date) : now,
            DEADLINE_FORMAT,
        ),
        contact: getContact(state, EV_CONTACT_TYPE.PLAN),
        isActive: plan[EV_PLAN_SERVICE_PROP.IS_ACTIVE],
        isExpired: plan[EV_PLAN_SERVICE_PROP.IS_EXPIRED],
        communication: getCommunication(
            state.eventCommunication,
            EV_TARGET.PLAN,
        ),
    };
};

const getReport = (state: RootState) => {
    const { serviceResults, eventReport } = state;

    return {
        resultStatus: state.eventItemMenu.type,
        description: eventReport.report[EV_REPORT_PROP.COMMENT],
        noresultReason: eventReport.report[EV_REPORT_PROP.NORESULT_REASON],
        contact: getContact(state, EV_CONTACT_TYPE.REPORT),
        // В results бэк ждёт ровно четыре флага, полный список — в spontaneous.
        results: {
            edu: serviceResults[EV_SERVICE_PLAN_CODE.LEARNING],
            edu_first: serviceResults[EV_SERVICE_PLAN_CODE.LEARNING_FIRST],
            presentation: serviceResults[EV_SERVICE_PLAN_CODE.PRESENTATION],
            signal: serviceResults[EV_SERVICE_PLAN_CODE.SS],
        },
        spontaneous: getSpontaneousItems(serviceResults),
        communication: getCommunication(
            state.eventCommunication,
            EV_TARGET.REPORT,
        ),
    };
};

/** Тело отчёта для `POST /api/event-service/calling`. */
export const buildReportBody = (state: RootState, now = new Date()) => ({
    bx: getBx(state),
    domain: state.app.domain,
    plan: getPlan(state, now),
    report: getReport(state),
    // ID компании здесь есть всегда: без неё форма не открывается.
    placement: state.app.bitrix.placement as Placement &
        CallingEventDto['placement'],
    // ID внутри задачи Битрикс присылает строками, бэк приводит их сам.
    currentTask: state.eventTask
        .current as unknown as CallingEventDto['currentTask'],
    departament: { currentUser: state.app.bitrix.user },
    operationId: state.event.operationId,
});
