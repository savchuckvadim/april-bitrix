import type { ReportSourceStatus } from '@/modules/feature/report-flow';
import type { ReportFlowKind } from '@/modules/feature/report-flow/model/report-queue.util';
import { trackReportWait, type ReportWait } from './report-main-loader.util';

/*
 * Отсчёты ожидания по источникам — вне компонентов: тело отчёта
 * размонтируется (уход на другую страницу и обратно), а таймер у запроса
 * один, и каркас заново не показывается.
 */
const waits: Record<ReportFlowKind, ReportWait | null> = {
    report: null,
    calling: null,
};

/** Учесть текущее состояние источника и вернуть его ожидание. */
export const rememberReportWait = (
    kind: ReportFlowKind,
    status: ReportSourceStatus,
    requestKey: string,
    now: number,
): ReportWait | null => {
    waits[kind] = trackReportWait(waits[kind], status, requestKey, now);
    return waits[kind];
};

/** Забыть отсчёты — для тестов. */
export const resetReportWaitMemory = (): void => {
    waits.report = null;
    waits.calling = null;
};
