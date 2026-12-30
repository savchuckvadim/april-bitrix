import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import {
    EV_REPORT_PROP,
    EventReportStateReport,
} from '../type/event-report-type';
import { getInitialNoresultReason } from '../lib/noresult-reason';

export interface EventReportState {
    report: EventReportStateReport;
}

const getInitialState = (): EventReportState => ({
    report: {
        [EV_REPORT_PROP.NORESULT_REASON]: getInitialNoresultReason(),
        [EV_REPORT_PROP.COMMENT]: '',
    },
});

const eventReportSlice = createSlice({
    name: 'eventReport',
    initialState: getInitialState(),
    reducers: {
        setComment: (
            state: EventReportState,
            action: PayloadAction<string>,
        ) => {
            state.report[EV_REPORT_PROP.COMMENT] = action.payload;
        },
        clean: getInitialState,
    },
});

export const eventReportReducer = eventReportSlice.reducer;
export const eventReportActions = eventReportSlice.actions;
