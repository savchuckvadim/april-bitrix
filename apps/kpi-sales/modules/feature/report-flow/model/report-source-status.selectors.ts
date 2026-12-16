import type { RootState } from '@/modules/app/model/store';
import {
    reportSourceStatus,
    type ReportSourceStatus,
} from '../lib/report-source-status.util';

/*
 * Готовность событий и звонков для показа (см. reportSourceStatus).
 * Селекторы возвращают строку — подписка не перерисовывает компонент, пока
 * статус не сменился.
 */

/** Готовность событий отчёта (state.report). */
export const selectEventsSourceStatus = (
    state: RootState,
): ReportSourceStatus =>
    reportSourceStatus(state.report, state.report.isPeriodRequestScheduled);

/** Готовность статистики звонков (state.callingStatistics). */
export const selectCallingsSourceStatus = (
    state: RootState,
): ReportSourceStatus =>
    reportSourceStatus(
        state.callingStatistics,
        state.report.isPeriodRequestScheduled,
    );
