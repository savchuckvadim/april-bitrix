import {
    isBlockingFailure,
    type ReportLoadFailure,
} from '@/modules/shared/lib/report-load-failure/report-load-failure';
import type { ReportDataNeeds } from './report-data-needs.util';
import type { ReportFlowKind } from '../model/report-queue.util';

/**
 * Готовность данных источника отчёта (события или звонки) для показа:
 * - ready — данные пришли по действующему фильтру и сейчас не
 *   перезапрашиваются;
 * - pending — запрос идёт, запланирован (стрелки периода, пауза ~400 мс)
 *   или ещё не уходил: цифр пока нет, показывать «0» нельзя;
 * - failed — запрос по действующему фильтру упал: цифр нет до «Повторить».
 *   Упал «Пересчитать» уже загруженного периода — не failed, а ready: данные
 *   того же периода валидны, ошибка видна только плашкой.
 */
export type ReportSourceStatus = 'ready' | 'pending' | 'failed';

/** Флаги источника в сторе (report / callingStatistics). */
export interface ReportSourceLoadState {
    isLoading: boolean;
    isFetched: boolean;
    failure: ReportLoadFailure | null;
}

/** Готовность одного источника; isPeriodRequestScheduled — общий для обоих. */
export const reportSourceStatus = (
    source: ReportSourceLoadState,
    isPeriodRequestScheduled: boolean,
): ReportSourceStatus => {
    if (isPeriodRequestScheduled || source.isLoading) return 'pending';
    if (isBlockingFailure(source.failure)) return 'failed';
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

/** Упавший источник для плашки: какой и остались ли его данные на экране. */
export interface FailedReportSource {
    source: ReportFlowKind;
    /** Упал «Пересчитать» показанного периода — прежний расчёт на экране. */
    keepsData: boolean;
}

/**
 * Упавшие источники из нужных сейчас (нужды вкладки и заявки вне неё) — для
 * плашки «Не удалось загрузить: …» и кнопки «Повторить». Источник, который
 * сейчас не нужен, плашку не показывает: «Повторить» его бы не запросил.
 * Пока запрос нового периода после стрелок запланирован — пусто: ошибка
 * относится к прежнему периоду. Порядок: события, потом звонки.
 */
export const failedReportSources = (
    needs: Pick<ReportDataNeeds, 'events' | 'callings'>,
    failures: Readonly<Record<ReportFlowKind, ReportLoadFailure | null>>,
    isPeriodRequestScheduled = false,
): FailedReportSource[] => {
    const failed: FailedReportSource[] = [];
    if (isPeriodRequestScheduled) return failed;
    if (needs.events && failures.report) {
        failed.push({ source: 'report', keepsData: failures.report.keepsData });
    }
    if (needs.callings && failures.calling) {
        failed.push({
            source: 'calling',
            keepsData: failures.calling.keepsData,
        });
    }
    return failed;
};
