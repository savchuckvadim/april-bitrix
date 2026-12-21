'use client';

import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { KPI_SHEET_WATCH } from '../../consts/kpi-sheet.const';
import type {
    KpiSheetPeriod,
    KpiSheetStatus,
    KpiSheetWriteResult,
} from '../../model';
import {
    isWriteSettled,
    writeWatchOf,
    type KpiSheetWriteWatch,
} from '../kpi-sheet-actions-view';
import { shownKpiSheetStatus } from '../kpi-sheet-view';
import { KPI_SHEET_LIST_KEY, useKpiSheetStatus } from './use-kpi-sheet';

/**
 * Состояние дней портала для карточки:
 * - месяц не загрузился — на экране остаётся последний удачный ответ того
 *   же портала (`shown`, `stale`), а не пустая карточка без кнопок;
 * - пока идёт поставленная запись, состояние само перечитывается — до
 *   попытки по дням периода или до предела времени; в конце — перечитать
 *   общий список (последняя дата и ошибки). Новое наблюдение, пока идёт
 *   старое, не начинается (кнопка записи на это время закрыта).
 */
export const useWatchedKpiSheetStatus = (period: KpiSheetPeriod) => {
    const [watch, setWatch] = useState<KpiSheetWriteWatch | null>(null);
    const [lastGood, setLastGood] = useState<KpiSheetStatus | null>(null);
    const status = useKpiSheetStatus(
        period,
        watch ? KPI_SHEET_WATCH.pollMs : false,
    );
    const qc = useQueryClient();
    const days = status.data?.days;

    useEffect(() => {
        if (status.data && !status.isPlaceholderData) setLastGood(status.data);
    }, [status.data, status.isPlaceholderData]);

    useEffect(() => {
        if (!watch) return;
        const finish = () => {
            setWatch(null);
            void qc.invalidateQueries({ queryKey: KPI_SHEET_LIST_KEY });
        };
        if (days && isWriteSettled(days, watch)) {
            finish();
            return;
        }
        const timer = setTimeout(finish, Math.max(0, watch.until - Date.now()));
        return () => clearTimeout(timer);
    }, [watch, days, qc]);

    const shown = shownKpiSheetStatus(status.data, lastGood, period.domain);
    const backfillDays = shown.status?.settings.backfillDays;
    const startWatch = useCallback(
        (result: KpiSheetWriteResult) => {
            if (backfillDays === undefined) return;
            const next = writeWatchOf(result, backfillDays, new Date());
            setWatch(current => current ?? next);
        },
        [backfillDays],
    );

    return { status, shown, watching: watch !== null, startWatch };
};
