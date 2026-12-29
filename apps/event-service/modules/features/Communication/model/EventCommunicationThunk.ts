import type { AppDispatch } from '@/modules/app/model/store';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import type { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import {
    getTaskCommunication,
    getUsualCommunication,
} from '../lib/communication-util';
import { eventCommunicationActions } from './EventCommunicationSlice';

/** Вид следующего события выбран — подставляем обычную для него связь. */
export const setPlanCommunication =
    (eventType?: EV_SERVICE_PLAN_CODE) => (dispatch: AppDispatch) => {
        dispatch(
            eventCommunicationActions.setCommunication({
                target: EV_TARGET.PLAN,
                ...getUsualCommunication(eventType),
            }),
        );
    };

/** Форму открыли: по задаче или новую (`task === null`). */
export const communicationInit =
    (task: EventTask | null) => (dispatch: AppDispatch) => {
        dispatch(
            eventCommunicationActions.setCommunication({
                target: EV_TARGET.REPORT,
                ...getTaskCommunication(task),
            }),
        );
        dispatch(setPlanCommunication());
    };
