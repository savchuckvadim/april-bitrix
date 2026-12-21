'use client';

import { KPI_SHEET_TEXT } from '../../../consts/kpi-sheet.const';
import { kpiSheetSummaryText } from '../../../lib/kpi-sheet-view';
import type { KpiSheetStatus } from '../../../model';
import { KpiSheetDayGrid } from './KpiSheetDayGrid';
import { KpiSheetDayProblems } from './KpiSheetDayProblems';

const T = KPI_SHEET_TEXT;

interface KpiSheetDaysProps {
    /** Выбранный месяц (yyyy-MM). */
    month: string;
    /** Последний месяц, который можно выбрать (текущий). */
    maxMonth: string;
    onMonthChange: (month: string) => void;
    status: KpiSheetStatus;
}

/** Дни выбранного месяца: выбор месяца, сводка, сетка дней и причины. */
export const KpiSheetDays = ({
    month,
    maxMonth,
    onMonthChange,
    status,
}: KpiSheetDaysProps) => (
    <div className="space-y-2 border-t pt-3">
        <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium">{T.daysTitle}</span>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
                {T.monthLabel}
                <input
                    type="month"
                    value={month}
                    max={maxMonth}
                    onChange={event => {
                        if (event.target.value)
                            onMonthChange(event.target.value);
                    }}
                    className="h-7 rounded-md border bg-background px-2 text-sm text-foreground"
                />
            </label>
        </div>
        <p className="text-xs text-muted-foreground">
            {kpiSheetSummaryText(status.days, status.summary.rows)}
        </p>
        <KpiSheetDayGrid days={status.days} />
        <KpiSheetDayProblems days={status.days} />
    </div>
);
