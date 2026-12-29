import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { EV_SS_CheckList } from '../type/event-ss-type';

export interface EVServiceSignalState {
    checklists: EV_SS_CheckList[] | null;
    isLoading: boolean;
    /** Вместо формы открыт текст сигнала. */
    isActive: boolean;
}

const initialState: EVServiceSignalState = {
    checklists: null,
    isLoading: false,
    isActive: false,
};

const serviceSignalSlice = createSlice({
    name: 'serviceSignal',
    initialState,
    reducers: {
        setCheckLists: (
            state: EVServiceSignalState,
            action: PayloadAction<EV_SS_CheckList[]>,
        ) => {
            state.checklists = action.payload;
        },
        setActiveStatus: (
            state: EVServiceSignalState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.isActive = action.payload.status;
        },
        setLoadingStatus: (
            state: EVServiceSignalState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.isLoading = action.payload.status;
        },
        check: (
            state: EVServiceSignalState,
            action: PayloadAction<{ checkboxId: string; isDone: boolean }>,
        ) => {
            const { checkboxId, isDone } = action.payload;
            const checkbox = state.checklists
                ?.flatMap(checkList => checkList.checkboxes)
                .find(item => item.ID === checkboxId);
            if (checkbox) checkbox.IS_COMPLETE = isDone ? 'Y' : 'N';
        },
        clean: () => initialState,
    },
});

export const serviceSignalReducer = serviceSignalSlice.reducer;
export const serviceSignalActions = serviceSignalSlice.actions;
