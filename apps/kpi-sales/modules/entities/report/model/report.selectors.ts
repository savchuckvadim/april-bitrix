import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { splitPendingColumns } from '../lib/report-pending.util';

const NO_PENDING: readonly string[] = [];

/**
 * Строки событий для расчётов поверх них (конверсии, награды): без колонок,
 * которые ещё считаются (предварительные цифры отчёта по частям) — у сервера
 * там 0-заглушка, и шаг с такой колонкой посчитался бы от нуля. Нечего
 * убирать — те же строки стора (та же ссылка).
 */
export const selectCountedReportRows = createSelector(
    [
        (state: RootState) => state.report.report,
        (state: RootState) => state.report.provisional?.pending ?? NO_PENDING,
    ],
    (report, pending) => splitPendingColumns(report, pending).report,
);
