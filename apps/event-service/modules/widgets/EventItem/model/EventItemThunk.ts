import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { eventTaskActions } from '@/modules/entities/EventTask';
import { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import { setCurrentReportContact } from '@/modules/entities/EventContact/model/EventContactThunk';
import { isSignalTask } from '@/modules/entities/EventServiceTask/lib/task-groups';
import {
    serviceResultsActions,
    ServiceResultsState,
} from '@/modules/entities/ServiceResults/model/ServiceResultsSlice';
import { eventCommunicationActions } from '@/modules/features/Communication';
import { communicationInit } from '@/modules/features/Communication/model/EventCommunicationThunk';
import {
    fetchSSCheckbox,
    serviceSignalActions,
} from '@/modules/features/ServiceSiganal';
import { eventActions } from '@/modules/processes/event';
import { ROUTE_EVENT } from '@/modules/processes/routes/types/router-type';
import { EventItemResultType, eventItemActions } from './EventItemSlice';

/** Открыть форму отчёта: по задаче из списка или новую (`task === null`). */
export const getResultMenu =
    (type: EventItemResultType, task: EventTask | null) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();

        dispatch(eventTaskActions.setCurrentTask({ task }));
        dispatch(communicationInit(task));
        dispatch(setCurrentReportContact(task));
        dispatch(
            eventItemActions.setEventItemMenuStatus({
                status: true,
                menuType: type,
            }),
        );
        dispatch(eventActions.setCurrentPage({ page: ROUTE_EVENT.ITEM }));

        if (!task) return;

        if (isSignalTask(state, task)) {
            dispatch(fetchSSCheckbox(task));
        }

        if (type !== EventItemResultType.RESULT) {
            dispatch(cleanItemMenu());
            return;
        }

        // Отчёт по состоявшемуся событию сразу отмечает его результатом.
        if (Object.keys(state.serviceResults).includes(task.eventType)) {
            dispatch(
                serviceResultsActions.setInit({
                    prop: task.eventType as keyof ServiceResultsState,
                }),
            );
        }
    };

const cleanItemMenu = () => (dispatch: AppDispatch) => {
    dispatch(serviceResultsActions.clean());
    dispatch(eventCommunicationActions.clean());
    dispatch(serviceSignalActions.clean());
};

const closeItemMenu = (page: ROUTE_EVENT) => (dispatch: AppDispatch) => {
    dispatch(eventActions.setCurrentPage({ page }));
    dispatch(eventTaskActions.setCurrentTask({ task: null }));
    dispatch(
        eventItemActions.setEventItemMenuStatus({
            status: false,
            menuType: null,
        }),
    );
    dispatch(cleanItemMenu());
};

export const cancelResultMenu = () => closeItemMenu(ROUTE_EVENT.LIST);

export const finishResultMenu = () => closeItemMenu(ROUTE_EVENT.FINISH);
