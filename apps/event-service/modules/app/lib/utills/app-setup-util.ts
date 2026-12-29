import { BXTask, BXUser, Placement } from '@workspace/bx';
import type { AppDispatch } from '../../model/store';
import { appActions } from '../../model/slice/AppSlice';
import { APP_DISPLAY_MODE } from '../../types/app/app-type';
import { EntitiesFromPlacement } from './placement-util';
import {
    initialEventServiceTasks,
    initialServiceTasksFromCurrentTask,
} from '@/modules/entities/EventServiceTask/model/EventServiceTaskThunk';

/** Push the resolved Bitrix entities into the app state. */
export const initAppEntities = (
    dispatch: AppDispatch,
    entities: EntitiesFromPlacement,
    domain: string,
    user: BXUser | null,
    placement: Placement | null,
    display: APP_DISPLAY_MODE,
): void => {
    dispatch(
        appActions.setAppData({
            domain,
            user,
            placement: entities.companyPlacement.options.ID
                ? entities.companyPlacement
                : placement,
            company: entities.currentCompany,
            deal: entities.currentDeal,
            task: entities.currentTask as unknown as BXTask | null,
            display,
        }),
    );
};

/** Initialize the task list for the current department . */
export const initAppTask = (
    dispatch: AppDispatch,
    currentTask: BXTask | null,
    domain: string,
    userId: number,
    companyId: number,
): void => {
    if (!currentTask) {
        dispatch(initialEventServiceTasks(null, userId, companyId, domain));
    } else {
        dispatch(initialServiceTasksFromCurrentTask([currentTask]));
    }
};
