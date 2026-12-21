import { KPI_SHEET_TEXT } from '../../../consts/kpi-sheet.const';
import { kpiSheetSummaryText } from '../../../lib/kpi-sheet-view';
import type { KpiSheetStatus } from '../../../model';
import { KpiSheetDayGrid } from './KpiSheetDayGrid';
import { KpiSheetDayProblems } from './KpiSheetDayProblems';

/** Дни месяца: сводка, сетка дней и причины (месяц выбирается вверху карточки). */
export const KpiSheetDays = ({ status }: { status: KpiSheetStatus }) => (
    <div className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">{KPI_SHEET_TEXT.daysTitle}</p>
        <p className="text-xs text-muted-foreground">
            {kpiSheetSummaryText(status.days, status.summary.rows)}
        </p>
        <KpiSheetDayGrid days={status.days} />
        <KpiSheetDayProblems days={status.days} />
    </div>
);
