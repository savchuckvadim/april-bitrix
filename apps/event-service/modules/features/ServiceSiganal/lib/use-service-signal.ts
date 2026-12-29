import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { serviceSignalActions } from '../model/ServiceSignalSlice';
import {
    getDoneAllcheckBoxes,
    updateSSCheckbox,
} from '../model/ServiceSignalThunk';
import type { EV_SS_CheckList } from '../type/event-ss-type';

/** Сигнал открытой задачи: текст, чек-листы и отметки в них. */
export const useServiceSignal = () => {
    const dispatch = useAppDispatch();
    const task = useAppSelector(state => state.eventTask.current);
    const { isActive, checklists } = useAppSelector(
        state => state.serviceSignal,
    );

    return {
        text: task?.description,
        isTextOpen: isActive,
        toggleText: () =>
            dispatch(
                serviceSignalActions.setActiveStatus({ status: !isActive }),
            ),
        checkLists: checklists ?? [],
        check: (checkboxId: string, isDone: boolean) => {
            if (task) dispatch(updateSSCheckbox(task.id, checkboxId, isDone));
        },
        checkAll: (checkList: EV_SS_CheckList) =>
            dispatch(getDoneAllcheckBoxes(checkList)),
    };
};
