import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { getDownload, EDownloadType } from './download-thunk';
import { useReport } from '@/modules/entities/report/model/useReport';
import { resolveDownloadAvailability } from '../lib/download-availability.util';
import { isBlockingFailure } from '@/modules/shared/lib/report-load-failure/report-load-failure';
// Прямой путь (не барель фичи): нужен один селектор.
import { selectIsSnapshotShown } from '@/modules/feature/report-snapshot/model/report-snapshot.selectors';

export default function useDownload() {
    const dispatch = useAppDispatch();
    const isDownloading = useAppSelector(state => state.download.isDownloading);
    const downloadType = useAppSelector(state => state.download.downloadType);
    const reportType = useAppSelector(state => state.reportType.current);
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
    // Предварительные цифры событий (отчёт по частям) — итог ещё считается.
    const isEventsProvisional = useAppSelector(
        state => state.report.provisional !== null,
    );
    const {
        report,
        isLoading,
        isFetched,
        failure,
        isPeriodRequestScheduled,
    } = useReport();
    const handleDownload = (type: EDownloadType) => {
        dispatch(getDownload(type, report));
    };
    return {
        isDownloading,
        downloadType,
        handleDownload,
        /**
         * Есть ли что выгружать на текущей вкладке и загружены ли данные.
         * Запрос нового периода после стрелок ещё не ушёл — данные прежнего
         * периода, выгрузка ждёт так же, как при загрузке. Запрос упал —
         * выгружать нечего. На экране снимок прошлого раза или
         * предварительные цифры — ждём свежих, окончательных.
         */
        availability: resolveDownloadAvailability(reportType, {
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
        }),
    };
}
