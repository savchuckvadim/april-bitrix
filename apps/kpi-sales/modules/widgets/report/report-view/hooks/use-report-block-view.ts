'use client';

import type { ReportSourceStatus } from '@/modules/feature/report-flow';
import { useLongWait } from '@/modules/shared/lib/hooks/use-long-wait';
import {
    resolveReportBlockView,
    type ReportBlockView,
} from '../lib/report-block-view.util';
import { REPORT_LONG_WAIT_MS } from '../lib/report-blocks.consts';

/**
 * Состояние блока тела отчёта по готовности его источника: что показать
 * (resolveReportBlockView) и затянулось ли ожидание — тогда «считаем…»
 * дополняется подсказкой (прежние «63 с — ещё считается», теперь внутри
 * блока).
 */
export const useReportBlockView = (
    status: ReportSourceStatus,
    hasData: boolean,
): { view: ReportBlockView; isLongWait: boolean } => {
    const view = resolveReportBlockView(status, hasData);
    const isLongWait = useLongWait(view === 'pending', REPORT_LONG_WAIT_MS);
    return { view, isLongWait };
};
