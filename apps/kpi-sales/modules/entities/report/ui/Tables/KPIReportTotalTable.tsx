'use client'
import React, { useMemo } from 'react';
import type { RTableAction } from '@workspace/april-ui';
import {
    defaultIndicatorLabeler,
    type IndicatorLabeler,
} from '@/modules/shared/lib/indicator-labels';
import {
    ReportTotalTable,
    type TableTotalsDecorator,
    type TableViewDecorator,
} from '@/modules/shared';
import { Filter, ReportData } from '../../model/types/report/report-type';
import { getReportTotalColumns } from '../../lib/report-totals.util';
import {
    pendingTotalColumns,
    type ReportPendingCellView,
} from '../../lib/report-pending.util';

interface KPIReportTotalTableProps {
    report: ReportData[];
    /**
     * Колонки, которые ещё считаются (предварительные цифры): итог «…»
     * вместо суммы. Нет — итог как раньше.
     */
    pendingColumns?: readonly Filter[];
    /**
     * Вид итога этих колонок: по умолчанию «…» (итог ждём); итог не пришёл —
     * «—» с подсказкой про «Повторить» (useReport().pendingCell).
     */
    pendingCell?: ReportPendingCellView;
    /** Выводимые названия показателей; по умолчанию — исходные без лишних пробелов. */
    labelOf?: IndicatorLabeler;
    /** Дополнение итога колонками (итог плана слева от итога факта); нет — как есть. */
    withPlanTotals?: TableTotalsDecorator;
    /** Вид таблицы (закреплённый столбец, шапка, заливка); нет — как раньше. */
    withTableView?: TableViewDecorator;
}

/** Нет колонок, которые ещё считаются. */
const NO_PENDING: readonly Filter[] = [];

export const KPIReportTotalTable: React.FC<KPIReportTotalTableProps> = ({
    report,
    pendingColumns = NO_PENDING,
    pendingCell,
    labelOf = defaultIndicatorLabeler,
    withPlanTotals,
    withTableView,
}) => {
    // Общие суммы по каждому показателю, «…» у ещё не посчитанных (+ итог
    // плана, если включён)
    const columns = useMemo(() => {
        const totals: RTableAction[] = [
            ...getReportTotalColumns(report ?? [], labelOf).map(
                ({ code, name, value }) => ({ code, name, value }),
            ),
            ...pendingTotalColumns(pendingColumns, labelOf, pendingCell),
        ];
        if (!withPlanTotals) return totals;
        const userIds = (report ?? []).map(row =>
            Number(row.user?.ID ?? row.id),
        );
        return withPlanTotals(totals, userIds);
    }, [report, pendingColumns, pendingCell, labelOf, withPlanTotals]);

    return <ReportTotalTable columns={columns} withTableView={withTableView} />;
};
