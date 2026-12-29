import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import type {
    BXCompany,
    BXDeal,
    BXTask,
    BXUser,
    Placement,
} from '@workspace/bx';
import { APP_DISPLAY_MODE, APP_ERROR } from '../../types/app/app-type';

export interface AppState {
    domain: string;
    bitrix: {
        user: BXUser | null;
        company: BXCompany | null;
        deal: BXDeal | null;
        placement: Placement | null;
        task: BXTask | null;
    };
    display: {
        mode: APP_DISPLAY_MODE;
        /** Вкладка карточки CRM: приложение живёт в рамке со своим скроллом. */
        isDetailTab: boolean;
    };
    initialized: boolean;
    isLoading: boolean;
    /** Почему приложение не запустилось; `null` — всё в порядке. */
    error: APP_ERROR | null;
}

export interface SetAppDataPayload {
    domain: string;
    user: BXUser | null;
    placement: Placement | null;
    deal: BXDeal | null;
    company: BXCompany | null;
    task: BXTask | null;
    display: AppState['display'];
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
    display: { mode: APP_DISPLAY_MODE.PUBLIC, isDetailTab: false },
    initialized: false,
    isLoading: false,
    error: null,
};

const appSlice = createSlice({
    name: 'app',
    initialState,
    reducers: {
        isLoading: (
            state: AppState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.isLoading = action.payload.status;
        },
        setAppData: (
            state: AppState,
            action: PayloadAction<SetAppDataPayload>,
        ) => {
            const { domain, display, ...bitrix } = action.payload;
            state.domain = domain;
            state.bitrix = bitrix;
            state.display = display;
        },
        setInitializedSuccess: (state: AppState) => {
            state.initialized = true;
        },
        setInitializedError: (
            state: AppState,
            action: PayloadAction<APP_ERROR>,
        ) => {
            state.initialized = true;
            state.error = action.payload;
        },
        reload: (state: AppState) => {
            state.initialized = false;
            state.error = null;
        },
    },
});

export const appReducer = appSlice.reducer;
export const appActions = appSlice.actions;
