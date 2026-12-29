import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_TYPE,
    type CommunicationCode,
    type CommunicationCodes,
    type CommunicationItem,
} from '../type/communications-type';

/** Справочник формы: коды и названия лежат в перечислениях под одним ключом. */
export const fillCommunicationItems = <T extends CommunicationCode>(
    codes: Record<string, T>,
    names: Record<string, string>,
): CommunicationItem<T>[] =>
    Object.entries(codes).map(([key, code], id) => ({
        id,
        code,
        name: names[key],
    }));

/** Обращение и сигнал начинает клиент, в остальном менеджер звонит сам. */
export const getUsualCommunication = (
    eventType?: EV_SERVICE_PLAN_CODE,
): CommunicationCodes => {
    const isSignal = eventType === EV_SERVICE_PLAN_CODE.SS;
    const isFromClient = isSignal || eventType === EV_SERVICE_PLAN_CODE.COMMER;

    return {
        type: isSignal ? COMMUNICATION_TYPE.SS : COMMUNICATION_TYPE.CALL,
        initiative: isFromClient
            ? COMMUNICATION_INITIATIVE.CLIENT
            : COMMUNICATION_INITIATIVE.MANAGER,
    };
};

/** Для отчёта — что записано в самой задаче, а если не всё, то обычное. */
export const getTaskCommunication = (
    task: Pick<
        EventTask,
        'eventType' | 'initiative' | 'communicationType'
    > | null,
): CommunicationCodes =>
    task?.initiative && task.communicationType
        ? { type: task.communicationType, initiative: task.initiative }
        : getUsualCommunication(task?.eventType);
