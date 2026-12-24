'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    resolveReportProvisionalNote,
    type ReportProvisionalNoteView,
} from '../lib/report-provisional-note.util';
import { useActiveReportDataNeeds } from './use-active-report-data-needs';

/**
 * Подпись предварительных цифр событий для шапки отчёта: «Данные на ЧЧ:ММ —
 * обновляем…» (всем); null — цифры окончательные или подпись не нужна.
 */
export const useReportProvisionalNote = (): ReportProvisionalNoteView | null => {
    const needs = useActiveReportDataNeeds();
    const provisional = useAppSelector(state => state.report.provisional);
    const isFailed = useAppSelector(state => state.report.failure !== null);
    const isPeriodRequestScheduled = useAppSelector(
        state => state.report.isPeriodRequestScheduled,
    );
    return useMemo(
        () =>
            resolveReportProvisionalNote({
                provisional,
                isFailed,
                needsEvents: needs.events,
                isPeriodRequestScheduled,
            }),
        [provisional, isFailed, needs.events, isPeriodRequestScheduled],
    );
};
