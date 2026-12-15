'use client';

import { cn } from '@workspace/ui/lib/utils';
import type { PlanCalendarCellView } from '../../lib/plan-calendar-view.util';
import {
    PLAN_CALENDAR_MODE,
    type PlanCalendarMode,
} from '../../lib/plans-by-day.consts';
import { formatPlanNumber } from '../../lib/plan-norms-view.util';
import { PLAN_CALENDAR_CELL_CLASS } from './plan-calendar.classes';

interface PlanCalendarCellProps {
    cell: PlanCalendarCellView;
    mode: PlanCalendarMode;
    /** Подпись кнопки для диктора: сотрудник и дата. */
    label: string;
    /** Подсказка при наведении: причина и комментарий. */
    hint: string | undefined;
    onOpen: () => void;
}

/**
 * Клетка календаря: отметка дня (½ / ✕) или план дня по показателю; точка
 * — правка плана на день. Выходные и праздники — серым. Нажатие открывает
 * правку дня.
 */
export const PlanCalendarCell = ({
    cell,
    mode,
    label,
    hint,
    onOpen,
}: PlanCalendarCellProps) => {
    const text =
        mode === PLAN_CALENDAR_MODE.marks
            ? cell.shareMark
            : cell.plan === null
              ? ''
              : formatPlanNumber(cell.plan);
    return (
        <td
            className={cn(
                PLAN_CALENDAR_CELL_CLASS.base,
                !cell.working && PLAN_CALENDAR_CELL_CLASS.offDay,
                cell.mark?.share === 0 && PLAN_CALENDAR_CELL_CLASS.absent,
            )}
        >
            <button
                type="button"
                aria-label={label}
                title={hint}
                onClick={onOpen}
                className={PLAN_CALENDAR_CELL_CLASS.button}
            >
                {text}
                {cell.override && mode === PLAN_CALENDAR_MODE.plan && (
                    <span
                        aria-hidden
                        className={PLAN_CALENDAR_CELL_CLASS.overrideDot}
                    >
                        •
                    </span>
                )}
            </button>
        </td>
    );
};
