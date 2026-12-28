'use client';

import { useEffect, useMemo } from 'react';
import type { RTableRow } from '@workspace/april-ui';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { buildAirtimeRequestKey } from '@/modules/entities/airtime/lib/airtime-request-key.util';
import { getTeamAirtime } from '@/modules/entities/airtime/model/airtime-thunks';
import { selectTeamAirtimeStatus } from '@/modules/entities/airtime/model/airtime.selectors';
import type {
    TableRowsDecorator,
    TableTotalsDecorator,
} from '@/modules/shared/lib/table-decorators';
import {
    buildAirtimeColumnData,
    withAirtimeCsvColumn,
    withAirtimeTableColumn,
    withAirtimeTotalColumn,
} from '../lib/airtime-column.util';
import { selectMergedAirtimeEnabled } from '../model/merged-airtime.selectors';

/** Колонка «Эфирное время» объединённого отчёта. */
export interface MergedAirtimeColumn {
    applyToRows: TableRowsDecorator;
    applyToTotals: TableTotalsDecorator;
    /** Строки CSV: минуты числом; данные не готовы — без колонки. */
    applyToCsv: (rows: readonly RTableRow[]) => RTableRow[];
}

/**
 * Колонка эфирного времени: включена настройкой портала и видна тем, кому
 * доступен блок «Эфирное время» команды; выключено — undefined, запрос не
 * уходит. Данные — тот же отчёт, что у блока: повторный запрос того же
 * периода и сотрудников thunk не шлёт.
 */
export const useMergedAirtimeColumn = (): MergedAirtimeColumn | undefined => {
    const dispatch = useAppDispatch();
    const enabled = useAppSelector(selectMergedAirtimeEnabled);
    const status = useAppSelector(selectTeamAirtimeStatus);
    const report = useAppSelector(state => state.airtime.team.data);
    // Период и сотрудники одним ключом: сменились — спрашиваем заново.
    const filterKey = useAppSelector(state =>
        buildAirtimeRequestKey(
            state.report.date.from,
            state.report.date.to,
            state.department.current,
        ),
    );

    useEffect(() => {
        if (enabled) void dispatch(getTeamAirtime());
    }, [dispatch, enabled, filterKey]);

    return useMemo<MergedAirtimeColumn | undefined>(() => {
        if (!enabled) return undefined;
        const data = buildAirtimeColumnData(status, report);
        return {
            applyToRows: rows => withAirtimeTableColumn(rows, data),
            applyToTotals: (columns, userIds) =>
                withAirtimeTotalColumn(columns, userIds, data),
            applyToCsv: rows => withAirtimeCsvColumn(rows, data),
        };
    }, [enabled, status, report]);
};
