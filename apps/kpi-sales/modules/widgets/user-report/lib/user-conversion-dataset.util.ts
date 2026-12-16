import type { ReportSourceStatus } from '@/modules/feature/report-flow/lib/report-source-status.util';
import { EMPTY_CONVERSION_DATASET } from '@/modules/feature/report-conversions/lib/conversion-sources.util';
import type { RatingDataset } from '@/modules/feature/report-rating';

/**
 * Датасет конверсий менеджера: merged-цепочка; merged пришёл без строк —
 * фолбэк на события. Пока данные merged-цепочки не готовы (грузятся или не
 * загрузились) — пусто: фолбэк на одни события показал бы другую цепочку.
 */
export const pickUserConversionDataset = (
    mergedStatus: ReportSourceStatus,
    merged: RatingDataset,
    kpi: RatingDataset,
): RatingDataset => {
    if (mergedStatus !== 'ready') return EMPTY_CONVERSION_DATASET;
    return merged.rows.length ? merged : kpi;
};
