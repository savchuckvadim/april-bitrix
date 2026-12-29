import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import type {
    BXCompany,
    BXDeal,
    BXTask,
    BXUser,
    Placement,
} from '@workspace/bx';
import { APP_DISPLAY_MODE } from '../../types/app/app-type';

export interface AppState {
    domain: string;
    bitrix: {
        user: BXUser | null;
        company: BXCompany | null;
        deal: BXDeal | null;
        placement: Placement | null;
        task: BXTask | null;
    };
    display: { mode: APP_DISPLAY_MODE };
    initialized: boolean;
    isLoading: boolean;
    error: { status: boolean; message: string };
}

export interface SetAppDataPayload {
    domain: string;
    user: BXUser | null;
    placement: Placement | null;
    deal: BXDeal | null;
    company: BXCompany | null;
    task: BXTask | null;
    display: APP_DISPLAY_MODE;
}

const initialState: AppState = {
    domain: '',
    bitrix: {
        user: null,
        company: null,
        deal: null,
        placement: null,
        task: null,
    },
    display: { mode: APP_DISPLAY_MODE.PUBLIC },
    initialized: false,
    isLoading: false,
    error: { status: false, message: '' },
};

const appSlice = createSlice({
    name: 'app',
    initialState,
    reducers: {
        isLoading: (state, action: PayloadAction<{ status: boolean }>) => {
            state.isLoading = action.payload.status;
        },
        setAppData: (state, action: PayloadAction<SetAppDataPayload>) => {
            const { domain, display, ...bitrix } = action.payload;
            state.domain = domain;
            state.bitrix = bitrix;
            state.display.mode = display;
        },
        setInitializedSuccess: state => {
            state.initialized = true;
        },
        setInitializedError: (
            state,
            action: PayloadAction<{ errorMessage: string }>,
        ) => {
            state.initialized = true;
            state.error.status = true;
            state.error.message = action.payload.errorMessage;
        },
        reload: state => {
            state.initialized = false;
            state.error = { status: false, message: '' };
        },
    },
});

export const appReducer = appSlice.reducer;
export const appActions = appSlice.actions;
