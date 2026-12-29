import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import {
    serviceResultsActions,
    type ServiceResultsState,
} from './ServiceResultsSlice';

/** Отметить или снять результат; вид открытой задачи снять нельзя. */
export const setCurrentServiceResult =
    (name: keyof ServiceResultsState) =>
    (dispatch: AppDispatch, getState: AppGetState) => {
        if (getState().eventTask.current?.eventType === name) return;
        dispatch(serviceResultsActions.setProp({ prop: name }));
    };
