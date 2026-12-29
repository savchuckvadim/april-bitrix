import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { reloadApp } from '@/modules/app/model/thunk/AppThunk';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import { getResultMenu } from '@/modules/widgets/EventItem';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';

export type OpenReport = (type: EventItemResultType, task: EventTask) => void;

/** Задачи компании и действия над списком. */
export const useEventList = () => {
    const dispatch = useAppDispatch();
    const tasks = useAppSelector(state => state.eventServiceTask.tasks) ?? [];

    const openReport: OpenReport = (type, task) => {
        dispatch(getResultMenu(type, task));
    };
    const createEvent = () => {
        dispatch(getResultMenu(EventItemResultType.NEW, null));
    };
    const reload = () => {
        dispatch(reloadApp());
    };

    return { tasks, openReport, createEvent, reload };
};
