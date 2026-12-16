import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { EDownloadType } from './download-thunk';

type TDownloadState = typeof initialState;

const initialState = {
    isDownloading: false as boolean,
    downloadType: null as EDownloadType | null,
    error: null as string | null,
    /**
     * Уведомление о прошедшей выгрузке под кнопкой (например, «Планы не
     * загрузились — файл выгружен без планов»); null — сказать нечего.
     */
    notice: null as string | null,
};
export const downloadSlice = createSlice({
    name: 'download',
    initialState,
    reducers: {
        setDownloadStatus: (
            state: TDownloadState,
            action: PayloadAction<{
                status: boolean;
                type: EDownloadType;
            }>,
        ) => {
            state.downloadType = action.payload.status
                ? action.payload.type
                : null;
            state.isDownloading = action.payload.status;
            // Новая выгрузка — прежнее уведомление уже не о ней
            if (action.payload.status) state.notice = null;
        },
        showDownloadNotice: (
            state: TDownloadState,
            action: PayloadAction<string>,
        ) => {
            state.notice = action.payload;
        },
        hideDownloadNotice: (state: TDownloadState) => {
            state.notice = null;
        },
    },
});
export const { setDownloadStatus, showDownloadNotice, hideDownloadNotice } =
    downloadSlice.actions;
export default downloadSlice.reducer;
