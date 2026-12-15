'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import {
    KPI_DAY_STATUS_LABELS,
    KPI_DAY_STORE_TEXT,
} from '../../../consts/kpi-day-store.const';
import {
    kpiDayStatusTone,
    shortDateTime,
} from '../../../lib/kpi-day-store-view';
import type { KpiDayStoreDay } from '../../../model';

/**
 * Ячейки одного источника за день: состояние (с текстом ошибки под ним,
 * полный — в подсказке), строк, когда загружен, закрыт ли. Источника нет —
 * пустые ячейки.
 */
export const KpiDayStoreDayCells = ({
    day,
}: {
    day: KpiDayStoreDay | null;
}) => {
    if (!day) return <td className="py-1" colSpan={4} />;
    return (
        <>
            <td className="py-1">
                <ToneBadge tone={kpiDayStatusTone(day.status)} size="sm">
                    {KPI_DAY_STATUS_LABELS[day.status]}
                </ToneBadge>
                {day.error && (
                    <span
                        className="block max-w-[240px] truncate text-xs text-destructive"
                        title={day.error}
                    >
                        {day.error}
                    </span>
                )}
            </td>
            <td className="py-1 text-right">
                {day.rowsCount.toLocaleString('ru-RU')}
            </td>
            <td className="py-1 text-right text-muted-foreground">
                {shortDateTime(day.syncedAt)}
            </td>
            <td
                className="py-1 text-center text-muted-foreground"
                title={shortDateTime(day.closedAt)}
            >
                {day.closed
                    ? KPI_DAY_STORE_TEXT.closedYes
                    : KPI_DAY_STORE_TEXT.closedNo}
            </td>
        </>
    );
};
