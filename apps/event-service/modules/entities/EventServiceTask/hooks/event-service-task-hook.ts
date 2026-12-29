import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { isSignalTask } from '../lib/task-groups';

/** Задача, по которой отчитываются, и сервисный ли это сигнал. */
export const useTask = () => {
    const currentTask = useAppSelector(state => state.eventTask.current);
    const isSS = useAppSelector(state =>
        isSignalTask(state, state.eventTask.current),
    );

    return { currentTask, isSS };
};
