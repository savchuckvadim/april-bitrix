import { format } from 'date-fns';
import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { API_METHOD } from '@workspace/api';
import {
    eventServiceAPI,
    EVS_ENDPOINT,
} from '@workspace/api/src/services/april-service-event-api';
import { getServiceTaskGroupId } from '@workspace/pbx';
import { eventReportActions } from '@/modules/entities/EventReport';
import { clearComment } from '@/modules/entities/EventReport/model/EventReportThunk';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { eventPlanServiceActions } from '@/modules/entities/EventPlan';
import {
    EV_PLAN_SERVICE_PROP,
    EV_SERVICE_PLAN_CODE,
} from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { EV_DEAL_PROP } from '@/modules/entities/EventDeal/type/event-deal-type';
import { eventServiceTaskActions } from '@/modules/entities/EventServiceTask';
import {
    getSpontaneousItems,
    serviceResultsActions,
} from '@/modules/entities/ServiceResults';
import { setCurrentReportContact } from '@/modules/entities/EventContact/model/EventContactThunk';
import { DUSER_ROLE } from '@/modules/features/Departament/type/department-type';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { finishResultMenu } from '@/modules/widgets/EventItem/model/EventItemThunk';
import { EV_TARGET } from '../types/ev-process-type';
import { eventActions, getEmptyErrors, hasErrors } from './EventSlice';

const REQUIRED_FIELD_TEXT = 'Не заполнено обязательное поле';

const sendServiceEvent =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const { domain, bitrix } = state.app;
        const { report } = state.eventReport;
        const planState = state.eventPlanService;
        const { serviceResults } = state;
        const communicationType = state.eventCommunication.type.current;
        const communicationInitiative =
            state.eventCommunication.initiative.current;

        const data = {
            bx: {
                taskGroupId: getServiceTaskGroupId(domain),
                companyId: bitrix.company && bitrix.company.ID,
                dealId: bitrix.deal && bitrix.deal.ID,
            },
            domain,
            plan: {
                responsibility: state.department[DUSER_ROLE.RESPONSIBLE],
                createdBy: state.department[DUSER_ROLE.CREATED_BY],
                type: planState[EV_PLAN_SERVICE_PROP.TYPE],
                name: planState[EV_PLAN_SERVICE_PROP.NAME],
                deadline: format(
                    new Date(planState[EV_PLAN_SERVICE_PROP.DATE]),
                    'dd.MM.yyyy HH:mm:ss',
                ),
                contact: state.contact.current.plan,
                isActive: planState.isActive,
                isExpired: planState.isExpired,
                communication: {
                    type: communicationType[EV_TARGET.PLAN],
                    initiative: communicationInitiative[EV_TARGET.PLAN],
                },
            },
            report: {
                resultStatus: state.eventItemMenu.type,
                description: report[EV_REPORT_PROP.COMMENT],
                noresultReason: report[EV_REPORT_PROP.NORESULT_REASON],
                contact: state.contact.current.report,
                results: {
                    edu: serviceResults[EV_SERVICE_PLAN_CODE.LEARNING],
                    edu_first:
                        serviceResults[EV_SERVICE_PLAN_CODE.LEARNING_FIRST],
                    presentation:
                        serviceResults[EV_SERVICE_PLAN_CODE.PRESENTATION],
                    signal: serviceResults[EV_SERVICE_PLAN_CODE.SS],
                },
                spontaneous: getSpontaneousItems(serviceResults),
                communication: {
                    type: communicationType[EV_TARGET.REPORT],
                    initiative: communicationInitiative[EV_TARGET.REPORT],
                },
            },
            placement: bitrix.placement,
            currentTask: state.eventTask.current,
            departament: { currentUser: bitrix.user },
        };

        await eventServiceAPI.service(
            EVS_ENDPOINT.SEND_EVENT,
            API_METHOD.POST,
            data,
        );

        dispatch(setCurrentReportContact(null));
        dispatch(eventServiceTaskActions.setCleanTasks());
        dispatch(clearComment());
        dispatch(serviceResultsActions.clean());
        dispatch(eventReportActions.clean());
        dispatch(eventPlanServiceActions.clean());
        dispatch(finishResultMenu());
    };

export const send =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const { eventPlanService: planState, eventDeal } = state;
        const errors = getEmptyErrors();

        if (!state.eventReport.report[EV_REPORT_PROP.COMMENT]) {
            errors[EV_REPORT_PROP.COMMENT] = 'Напишите комментарий';
        }

        const isNoResult =
            state.eventItemMenu.type === EventItemResultType.NORESULT;
        if (!isNoResult && planState.isActive && !planState.name) {
            errors[EV_PLAN_SERVICE_PROP.NAME] = REQUIRED_FIELD_TEXT;
        }

        // Даты договора обязательны, только когда нашлась сделка.
        if (eventDeal.isActive) {
            if (!eventDeal[EV_DEAL_PROP.CONTRACT_START].current) {
                errors[EV_DEAL_PROP.CONTRACT_START] = REQUIRED_FIELD_TEXT;
            }
            if (!eventDeal[EV_DEAL_PROP.CONTRACT_END].current) {
                errors[EV_DEAL_PROP.CONTRACT_END] = REQUIRED_FIELD_TEXT;
            }
        }

        if (hasErrors(errors)) {
            dispatch(eventActions.setErrors(errors));
            return;
        }
        dispatch(sendServiceEvent());
    };
