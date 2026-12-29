import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import { getResultMenu } from '@/modules/widgets/EventItem';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';

/** Задачи компании и переход к отчёту по выбранной. */
export const useEventList = () => {
    const dispatch = useAppDispatch();
    const tasks = useAppSelector(state => state.eventServiceTask.tasks) ?? [];

    const setResultMenuStatus = (
        status: EventItemResultType,
        task: EventTask | null,
    ) => {
        dispatch(getResultMenu(status, task));
    };

    return { tasks, setResultMenuStatus };
};
