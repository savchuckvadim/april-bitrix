import type {
    AppDispatch,
    AppGetState,
    RootState,
} from '@/modules/app/model/store';
import {
    clearFromLocalStorage,
    getFromLocalStorage,
    saveToLocalStorage,
} from '@workspace/api';
import { EV_REPORT_PROP } from '../type/event-report-type';
import { eventReportActions } from './EventReportSlice';

/** Черновик комментария свой у каждого сотрудника по каждой компании. */
const getCommentKey = ({ app }: RootState): string =>
    `${app.domain}_${app.bitrix.company.ID}_${app.bitrix.user.ID}_comment`;

export const saveComment =
    () => async (_dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        saveToLocalStorage(
            getCommentKey(state),
            state.eventReport.report[EV_REPORT_PROP.COMMENT],
            state.app.domain,
        );
    };

export const getSavedComment =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const comment = await getFromLocalStorage(
            getCommentKey(state),
            state.app.domain,
        );
        if (comment) {
            dispatch(eventReportActions.setComment(comment));
        }
    };

export const clearComment =
    () => async (_dispatch: AppDispatch, getState: AppGetState) => {
        clearFromLocalStorage(getCommentKey(getState()));
    };
