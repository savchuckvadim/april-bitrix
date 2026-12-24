import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { appActions } from '@/modules/app/model/AppSlice';
// Прямые пути к слайсам, не барели: модуль подключает стор.
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { digestActions } from '@/modules/entities/digest/model/digest-slice';
import type { ReportSnapshotKind } from '../consts/report-snapshot.consts';
import type {
    ReportSnapshotState,
    ShownSnapshot,
} from './report-snapshot.types';

const initialState: ReportSnapshotState = {
    report: null,
    calling: null,
    digest: null,
};

interface ShownPayload {
    kind: ReportSnapshotKind;
    requestKey: string;
    savedAt: number;
}

/** Свежий запрос по тому же ключу пошёл снова («Повторить») — опять «обновляем…». */
const refreshing = (shown: ShownSnapshot | null): void => {
    if (shown) shown.phase = 'refreshing';
};

/** Свежий расчёт не удался — снимок остаётся, но с честной подписью. */
const failed = (shown: ShownSnapshot | null): void => {
    if (shown) shown.phase = 'failed';
};

/**
 * Какие виды сейчас показаны из снимка и что со свежим расчётом. Подпись
 * живёт ровно столько, сколько запрос: свежие данные, новый ключ, вход в
 * «Смотреть как…» её снимают; неудача — переводит в «не удалось обновить».
 *
 * Показ снимка — те же действия данных (setFetchedReport, setFetched,
 * showSnapshot), а отметка `shown` приходит СЛЕДОМ: поэтому любое действие
 * данных снимает отметку, а показ снимка тут же ставит её снова. Так и
 * предварительные цифры отчёта по частям (setFetchedReport с provisional)
 * заменяют снимок: его подпись уходит, у них — своя («Данные на …»).
 */
const reportSnapshotSlice = createSlice({
    name: 'reportSnapshot',
    initialState,
    reducers: {
        shown: (
            state: ReportSnapshotState,
            action: PayloadAction<ShownPayload>,
        ) => {
            const { kind, requestKey, savedAt } = action.payload;
            state[kind] = { requestKey, savedAt, phase: 'refreshing' };
        },
    },
    extraReducers: builder => {
        builder
            .addCase(reportActions.setFetchedReport, state => {
                state.report = null;
            })
            .addCase(reportActions.clearReportData, state => {
                state.report = null;
            })
            .addCase(reportActions.setReportFailed, state => {
                failed(state.report);
            })
            .addCase(reportActions.setLoadingReportStatus, (state, action) => {
                if (action.payload) refreshing(state.report);
            })
            .addCase(callingStatisticsActions.setFetched, state => {
                state.calling = null;
            })
            .addCase(callingStatisticsActions.clearData, state => {
                state.calling = null;
            })
            .addCase(callingStatisticsActions.setFailed, state => {
                failed(state.calling);
            })
            .addCase(callingStatisticsActions.setLoading, (state, action) => {
                if (action.payload) refreshing(state.calling);
            })
            .addCase(digestActions.pending, (state, action) => {
                if (state.digest?.requestKey !== action.payload.requestKey) {
                    state.digest = null;
                    return;
                }
                refreshing(state.digest);
            })
            .addCase(digestActions.arrived, (state, action) => {
                if (state.digest?.requestKey === action.payload.requestKey) {
                    state.digest = null;
                }
            })
            .addCase(digestActions.failed, (state, action) => {
                const { requestKey } = action.payload;
                if (!requestKey || state.digest?.requestKey === requestKey) {
                    failed(state.digest);
                }
            })
            // Сами цифры снимка убирает слушатель (dropShownSnapshots).
            .addCase(appActions.setViewAsUser, () => initialState);
    },
});

export const reportSnapshotActions = reportSnapshotSlice.actions;
export const reportSnapshotReducer = reportSnapshotSlice.reducer;
