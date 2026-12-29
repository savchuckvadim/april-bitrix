import { format, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale/ru';
import type { BXTask } from '@workspace/bx';
import type { EventPlanServiceCall } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import { isSignalGroup } from './task-groups';
import { parseTaskDescription } from './task-description';
import { parseTaskTitle } from './task-title';

/** Просрочена ли задача; срок сегодня — «скоро», без срока не горит. */
export const getOverdueStatus = (
    deadline: string | null,
    now: Date = new Date(),
): EventTask['isExpired'] => {
    if (!deadline) return 'no';
    const date = new Date(deadline);
    if (date < now) return 'yes';
    return date.toDateString() === now.toDateString() ? 'almost' : 'no';
};

const formatDeadline = (deadline: string | null): string =>
    deadline
        ? format(parseISO(deadline), 'd MMMM yyyy HH:mm', { locale: ru })
        : '';

/** Задачи Битрикса → события списка: тип, название, срок, инициатива. */
export const toEventTasks = (
    tasks: BXTask[],
    eventTypes: EventPlanServiceCall[],
    signalGroups: number[],
): EventTask[] =>
    tasks.map(task => {
        const isSignal = isSignalGroup(task.groupId, signalGroups);
        return {
            ...task,
            ...parseTaskTitle(task.title, eventTypes, isSignal),
            ...parseTaskDescription(task.description, isSignal),
            isExpired: getOverdueStatus(task.deadline),
            deadline: formatDeadline(task.deadline),
            presentation: null,
            dealBase: null,
        } as EventTask;
    });
