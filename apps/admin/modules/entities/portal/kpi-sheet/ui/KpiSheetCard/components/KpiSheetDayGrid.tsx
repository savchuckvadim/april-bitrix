import { ToneBadge } from '@workspace/april-ui/badges';
import {
    KPI_SHEET_DAY_KINDS,
    KPI_SHEET_DAY_KIND_LABELS,
    KPI_SHEET_DAY_KIND_TONES,
} from '../../../consts/kpi-sheet.const';
import { dayLabel } from '../../../lib/kpi-sheet-format';
import { kpiSheetDayKind, kpiSheetDayTitle } from '../../../lib/kpi-sheet-view';
import type { KpiSheetDay } from '../../../model';

/**
 * Дни месяца компактно: ячейка на день цветом вида (записан, ошибка, в
 * другой таблице, не записан), подробность — в подсказке; над ними —
 * легенда цветов.
 */
export const KpiSheetDayGrid = ({ days }: { days: readonly KpiSheetDay[] }) => (
    <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
            {KPI_SHEET_DAY_KINDS.map(kind => (
                <ToneBadge
                    key={kind}
                    tone={KPI_SHEET_DAY_KIND_TONES[kind]}
                    variant="soft"
                    size="sm"
                >
                    {KPI_SHEET_DAY_KIND_LABELS[kind]}
                </ToneBadge>
            ))}
        </div>
        <div className="flex flex-wrap gap-1">
            {days.map(day => {
                const kind = kpiSheetDayKind(day);
                return (
                    <ToneBadge
                        key={day.day}
                        tone={KPI_SHEET_DAY_KIND_TONES[kind]}
                        variant="soft"
                        size="md"
                        title={kpiSheetDayTitle(day)}
                        className="w-12 tabular-nums"
                    >
                        {dayLabel(day.day)}
                    </ToneBadge>
                );
            })}
        </div>
    </div>
);
