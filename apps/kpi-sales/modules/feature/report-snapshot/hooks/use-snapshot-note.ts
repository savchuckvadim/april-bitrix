'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
// Прямой путь к хуку нужд, не барель фичи отчёта.
import { useActiveReportDataNeeds } from '@/modules/feature/report-flow/hooks/use-active-report-data-needs';
import {
    resolveScopeSnapshotNote,
    type SnapshotNoteScope,
    type SnapshotNoteView,
} from '../lib/snapshot-note.util';

/** Подпись снимка для шапки отчёта или дайджеста; null — цифры свежие. */
export const useSnapshotNote = (
    scope: SnapshotNoteScope,
): SnapshotNoteView | null => {
    const needs = useActiveReportDataNeeds();
    const shown = useAppSelector(state => state.reportSnapshot);
    const isPeriodRequestScheduled = useAppSelector(
        state => state.report.isPeriodRequestScheduled,
    );
    return useMemo(
        () =>
            resolveScopeSnapshotNote({
                scope,
                needs,
                shown,
                isPeriodRequestScheduled,
            }),
        [scope, needs, shown, isPeriodRequestScheduled],
    );
};
