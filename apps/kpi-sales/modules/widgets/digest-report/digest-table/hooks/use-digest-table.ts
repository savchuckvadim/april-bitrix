'use client';

import { useCallback, useMemo, useState } from 'react';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import {
    DIGEST_SECTION_STATUS,
    digestActions,
    isDigestTasksShown,
    isTodayIso,
    sumRows,
    type DigestMetricCode,
    type DigestRow,
} from '@/modules/entities/digest';
import { useDigestData } from '../../lib/digest-data.context';
import { useDigestDrillControls } from '../../lib/digest-drill.context';
import { drillCodeOf } from '../../lib/digest-drill.util';
import { catalogNames } from '../../lib/catalog-names.util';
import {
    DEFAULT_DIGEST_SORT,
    nextSort,
    sortDigestRows,
    type DigestCellContext,
    type DigestSort,
    type DigestSortKey,
} from '../lib/digest-table.util';
import { useDigestColumns } from './use-digest-columns';

/**
 * Сортировка, колонки (с настройкой видимости), подсказки ячеек, фокус по
 * клику на сотрудника и переход «что за числом» по клику на число.
 */
export const useDigestTable = () => {
    const dispatch = useAppDispatch();
    const { rows, report, parts, focusUserId, date } = useDigestData();
    const { openDrill } = useDigestDrillControls();
    const [sort, setSort] = useState<DigestSort>(DEFAULT_DIGEST_SORT);
    const columnSettings = useDigestColumns(isDigestTasksShown(report));
    const tasksPending = parts.tasks === DIGEST_SECTION_STATUS.pending;

    const cellContext = useMemo<DigestCellContext>(() => {
        const names = catalogNames(report.catalog);
        return {
            names: { types: names.types, reasons: names.reasons },
            tasks: {
                meta: report.tasksMeta ?? null,
                date,
                isPastDay: !isTodayIso(date),
            },
            tasksPending,
        };
    }, [report.catalog, report.tasksMeta, date, tasksPending]);

    const toggleSort = useCallback(
        (key: DigestSortKey) => setSort(current => nextSort(current, key)),
        [],
    );
    const toggleFocus = useCallback(
        (userId: number) => dispatch(digestActions.setFocusUser(userId)),
        [dispatch],
    );
    const openCell = useCallback(
        (userId: number, code: DigestMetricCode) => {
            const drillCode = drillCodeOf(code);
            if (drillCode) openDrill({ userId, code: drillCode });
        },
        [openDrill],
    );
    const sortedRowsOf = useCallback(
        (subset: readonly DigestRow[]) => sortDigestRows(subset, sort),
        [sort],
    );
    const totalsOf = useCallback((subset: readonly DigestRow[]) => sumRows(subset), []);

    return {
        rows,
        presentUserIds: rows.map(row => row.userId),
        sort,
        toggleSort,
        cellContext,
        columnSettings,
        focusUserId,
        toggleFocus,
        openCell,
        sortedRowsOf,
        totalsOf,
    };
};
