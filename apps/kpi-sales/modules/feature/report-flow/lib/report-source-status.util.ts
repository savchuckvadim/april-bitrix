import type { ReportDataNeeds } from './report-data-needs.util';
import type { ReportFlowKind } from '../model/report-queue.util';

/**
 * Готовность данных источника отчёта (события или звонки) для показа:
 * - ready — данные пришли по действующему фильтру и сейчас не
 *   перезапрашиваются;
 * - pending — запрос идёт, запланирован (стрелки периода, пауза ~400 мс)
 *   или ещё не уходил: цифр пока нет, показывать «0» нельзя;
 * - failed — запрос по действующему фильтру упал: цифр нет до «Повторить».
 */
export type ReportSourceStatus = 'ready' | 'pending' | 'failed';

/** Флаги источника в сторе (report / callingStatistics). */
export interface ReportSourceLoadState {
    isLoading: boolean;
    isFetched: boolean;
    isFailed: boolean;
}

/** Готовность одного источника; isPeriodRequestScheduled — общий для обоих. */
export const reportSourceStatus = (
    source: ReportSourceLoadState,
    isPeriodRequestScheduled: boolean,
): ReportSourceStatus => {
    if (isPeriodRequestScheduled || source.isLoading) return 'pending';
    if (source.isFailed) return 'failed';
    return source.isFetched ? 'ready' : 'pending';
};

/**
 * Готовность набора источников (объединённые данные): хоть один ждёт —
 * ждём все (половинный расчёт показывать нельзя); иначе хоть один упал —
 * упало; иначе готово. Пустой набор — готово.
 */
export const combineReportSourceStatuses = (
    statuses: readonly ReportSourceStatus[],
): ReportSourceStatus => {
    if (statuses.includes('pending')) return 'pending';
    if (statuses.includes('failed')) return 'failed';
    return 'ready';
};

/**
 * Упавшие источники из нужных сейчас (нужды вкладки и заявки вне неё) — для
 * плашки «Не удалось загрузить: …» и кнопки «Повторить». Порядок: события,
 * потом звонки.
 */
export const failedReportSources = (
    needs: Pick<ReportDataNeeds, 'events' | 'callings'>,
    failed: Readonly<Record<ReportFlowKind, boolean>>,
): ReportFlowKind[] => [
    ...(needs.events && failed.report ? (['report'] as const) : []),
    ...(needs.callings && failed.calling ? (['calling'] as const) : []),
];
