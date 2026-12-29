import type { RootState } from '@/modules/app/model/store';
import {
    getServiceSignalTaskGroupId,
    getServiceTaskGroupId,
} from '@workspace/pbx';
import type { TaskGroups } from '../api/task-groups-api';

export interface ActiveTaskGroups {
    calls: number;
    signals: number[];
}

/**
 * Группы, с которыми работает форма. Бэк не ответил или группа звонков не
 * настроена — действуют прежние номера, зашитые по порталам.
 */
export const resolveTaskGroups = (
    domain: string,
    reported: TaskGroups | null,
): ActiveTaskGroups => {
    const signals = reported?.signals ?? [];
    const isSignalsKnown = signals.length > 0 || Boolean(reported?.calls);

    return {
        calls: reported?.calls ?? getServiceTaskGroupId(domain),
        signals: isSignalsKnown
            ? signals
            : [getServiceSignalTaskGroupId(domain)],
    };
};

export const getTaskGroups = (state: RootState): ActiveTaskGroups =>
    resolveTaskGroups(state.app.domain, state.eventServiceTask.reportedGroups);

/** Сигнал — задача из любой группы сигналов. */
export const isSignalGroup = (
    groupId: number | string,
    signals: number[],
): boolean => signals.includes(Number(groupId));

export const isSignalTask = (
    state: RootState,
    task: { groupId: number | string } | null,
): boolean =>
    Boolean(task) && isSignalGroup(task.groupId, getTaskGroups(state).signals);
