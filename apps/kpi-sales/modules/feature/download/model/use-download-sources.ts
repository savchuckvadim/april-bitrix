'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
// Прямой путь (не барель фичи): нужен один селектор.
import { selectIsSnapshotShown } from '@/modules/feature/report-snapshot/model/report-snapshot.selectors';
import { isBlockingFailure } from '@/modules/shared/lib/report-load-failure/report-load-failure';
import type { DownloadSources } from '../lib/download-availability.util';

/**
 * Состояние событий и звонков для выгрузки (Excel и CSV блоков) — из стора.
 * Запрос нового периода после стрелок ещё не ушёл — данные прежнего
 * периода, выгрузка ждёт так же, как при загрузке. Запрос упал — выгружать
 * нечего. На экране снимок прошлого раза или предварительные цифры событий
 * (отчёт по частям) — ждём свежих, окончательных.
 */
export const useDownloadSources = (): DownloadSources => {
    const isCallingsLoading = useAppSelector(
        state => state.callingStatistics.isLoading,
    );
    const isCallingsFetched = useAppSelector(
        state => state.callingStatistics.isFetched,
    );
    const callingsFailure = useAppSelector(
        state => state.callingStatistics.failure,
    );
    const isEventsSnapshot = useAppSelector(selectIsSnapshotShown('report'));
    const isCallingsSnapshot = useAppSelector(selectIsSnapshotShown('calling'));
    const isEventsProvisional = useAppSelector(
        state => state.report.provisional !== null,
    );
    // Флаги событий — прямо из стора: строки отчёта здесь не нужны.
    const isLoading = useAppSelector(state => state.report.isLoading);
    const isFetched = useAppSelector(state => state.report.isFetched);
    const failure = useAppSelector(state => state.report.failure);
    const isPeriodRequestScheduled = useAppSelector(
        state => state.report.isPeriodRequestScheduled,
    );
    return {
        events: {
            isLoading: isLoading || isPeriodRequestScheduled,
            isFetched,
            isFailed: isBlockingFailure(failure),
            isSnapshot: isEventsSnapshot,
            isProvisional: isEventsProvisional,
        },
        callings: {
            isLoading: isCallingsLoading || isPeriodRequestScheduled,
            isFetched: isCallingsFetched,
            isFailed: isBlockingFailure(callingsFailure),
            isSnapshot: isCallingsSnapshot,
        },
    };
};
