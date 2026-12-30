import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { Bitrix } from '@workspace/bitrix';
import { BX_TASK_MARK } from '@workspace/bx/src/type/bitrix-type';
import { eventTaskActions } from '@/modules/entities/EventTask';
import { eventServiceTaskActions } from './EventServiceTaskSlice';

const getNextMark = (current: BX_TASK_MARK | null): BX_TASK_MARK =>
    current === BX_TASK_MARK.BAD ? BX_TASK_MARK.GOOD : BX_TASK_MARK.BAD;

/** Оценка сигнала: каждое нажатие переключает её на следующую. */
export const updateTaskMark =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const task = state.eventTask.current;
        if (!task || state.eventServiceTask.isMarkLoading) return;

        const mark = getNextMark(task.mark);
        const setMark = (value: BX_TASK_MARK | null) => {
            const payload = { id: task.id, mark: value };
            dispatch(eventServiceTaskActions.updateTaskMark(payload));
            dispatch(eventTaskActions.updateTaskMark(payload));
        };

        dispatch(
            eventServiceTaskActions.setIsMarkLoading({ isMarkLoading: true }),
        );
        setMark(mark);
        try {
            await Bitrix.getService().task.update(task.id, { MARK: mark });
        } catch (error) {
            console.error('Оценка задачи не сохранилась', error);
            setMark(task.mark);
        } finally {
            dispatch(
                eventServiceTaskActions.setIsMarkLoading({
                    isMarkLoading: false,
                }),
            );
        }
    };
