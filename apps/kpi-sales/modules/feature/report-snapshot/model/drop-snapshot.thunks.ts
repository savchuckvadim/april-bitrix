import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { digestActions } from '@/modules/entities/digest/model/digest-slice';
import type { ReportLoadFailure } from '@/modules/shared/lib/report-load-failure/report-load-failure';
// Прямой путь, не барель фичи: нужна память ключей.
import {
    forgetLoadedKey,
    type ReportFlowKind,
} from '@/modules/feature/report-flow/model/report-queue.util';
import type { ReportSnapshotState, ShownSnapshot } from './report-snapshot.types';

type GetState = () => RootState;

/** Действия источника: «грузится», очистка данных, ошибка запроса. */
const FLOW_ACTIONS = {
    report: {
        setLoading: reportActions.setLoadingReportStatus,
        clear: reportActions.clearReportData,
        setFailed: reportActions.setReportFailed,
    },
    calling: {
        setLoading: callingStatisticsActions.setLoading,
        clear: callingStatisticsActions.clearData,
        setFailed: callingStatisticsActions.setFailed,
    },
} as const;

/**
 * Убрать цифры снимка событий или звонков — вернуть то, что было бы без
 * него: свежий расчёт идёт — «считается»; не удался — ошибка без данных
 * (с «Повторить»). Ключ больше не загружен: запрос «по необходимости»
 * считает его новым.
 */
const dropFlowSnapshot = (
    dispatch: AppDispatch,
    kind: ReportFlowKind,
    shown: ShownSnapshot,
    failure: ReportLoadFailure | null,
): void => {
    const actions = FLOW_ACTIONS[kind];
    forgetLoadedKey(kind);
    // Загрузка — раньше очистки, как в самих запросах.
    if (shown.phase === 'refreshing') dispatch(actions.setLoading(true));
    dispatch(actions.clear());
    if (failure) dispatch(actions.setFailed({ ...failure, keepsData: false }));
};

/**
 * Вход в «Смотреть как…» (и выход из него): снимок там не показывается, а
 * отметки снимков сбрасывает сам слайс. Цифры, показанные из снимка
 * реального пользователя, уходят вместе с отметкой — иначе они остались бы
 * под плашкой «Смотреть как…» без подписи и выглядели бы свежими.
 *
 * shown — отметки снимков ДО сброса (getOriginalState слушателя).
 */
export const dropShownSnapshots =
    (shown: ReportSnapshotState) =>
    (dispatch: AppDispatch, getState: GetState): void => {
        const { report, callingStatistics } = getState();
        if (shown.report) {
            dropFlowSnapshot(dispatch, 'report', shown.report, report.failure);
        }
        if (shown.calling) {
            dropFlowSnapshot(
                dispatch,
                'calling',
                shown.calling,
                callingStatistics.failure,
            );
        }
        if (shown.digest) {
            dispatch(
                digestActions.dropSnapshot({
                    requestKey: shown.digest.requestKey,
                }),
            );
        }
    };
