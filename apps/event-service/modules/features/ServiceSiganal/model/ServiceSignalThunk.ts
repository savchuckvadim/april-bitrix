import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import {
    fetchCheckListItems,
    setCheckListItemDone,
} from '../api/checklist-api';
import { isDone, toCheckLists } from '../lib/check-list';
import type { EV_SS_CheckList } from '../type/event-ss-type';
import { serviceSignalActions } from './ServiceSignalSlice';

export const fetchSSCheckbox =
    (task: EventTask) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        if (getState().serviceSignal.isLoading) return;

        // Пока чек-лист грузился, могли открыть уже другую задачу.
        const isStillOpen = () => getState().eventTask.current?.id === task.id;

        dispatch(serviceSignalActions.setLoadingStatus({ status: true }));
        try {
            const items = await fetchCheckListItems(task.id);
            if (isStillOpen()) {
                dispatch(
                    serviceSignalActions.setCheckLists(toCheckLists(items)),
                );
            }
        } catch (error) {
            console.error('Чек-лист сигнала не загрузился', error);
        } finally {
            if (isStillOpen()) {
                dispatch(
                    serviceSignalActions.setLoadingStatus({ status: false }),
                );
            }
        }
    };

export const updateSSCheckbox =
    (taskId: number, checkboxId: string, isDone: boolean) =>
    async (dispatch: AppDispatch) => {
        dispatch(serviceSignalActions.check({ checkboxId, isDone }));
        try {
            await setCheckListItemDone(taskId, checkboxId, isDone);
        } catch (error) {
            console.error('Пункт чек-листа не сохранился', error);
            dispatch(
                serviceSignalActions.check({ checkboxId, isDone: !isDone }),
            );
        }
    };

export const getDoneAllcheckBoxes =
    (checkList: EV_SS_CheckList) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const task = getState().eventTask.current;
        if (!task) return;

        // По одному: пачкой Битрикс отвечает «слишком много запросов».
        for (const checkbox of checkList.checkboxes) {
            if (!isDone(checkbox)) {
                await dispatch(updateSSCheckbox(task.id, checkbox.ID, true));
            }
        }
    };
