'use client';

import { cn } from '@workspace/ui/lib/utils';
import {
    calendarMonthPlan,
    calendarRowCells,
    dayOfMonth,
    weekdayOf,
} from '../../lib/plan-calendar-view.util';
import {
    formatPlanDay,
    formatPlanNumber,
} from '../../lib/plan-norms-view.util';
import {
    PLAN_CALENDAR_MODE,
    type PlanCalendarMode,
} from '../../lib/plans-by-day.consts';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';
import type { PlanCalendar, PlanDayMark } from '../../model/plans-by-day.types';
import { PlanCalendarCell } from './PlanCalendarCell';
import {
    PLAN_CALENDAR_CELL_CLASS,
    PLAN_CALENDAR_NAME_CLASS,
} from './plan-calendar.classes';

const T = PLANS_BY_DAY_TEXT.calendar;

interface PlanCalendarGridProps {
    calendar: PlanCalendar;
    nameOf: (userId: number) => string;
    mode: PlanCalendarMode;
    /** Показатель плана дня (в режиме «План дня»). */
    code: string | null;
    reasonName: (reason: string | null) => string | null;
    onOpen: (userId: number, day: string) => void;
}

const markHint = (
    mark: PlanDayMark | null,
    reasonName: PlanCalendarGridProps['reasonName'],
) =>
    mark
        ? [reasonName(mark.reason), mark.comment].filter(Boolean).join(' — ') ||
          undefined
        : undefined;

/** Сотрудники × дни месяца: шапка с числами и днями недели, в плане дня — итог месяца. */
export const PlanCalendarGrid = ({
    calendar,
    nameOf,
    mode,
    code,
    reasonName,
    onOpen,
}: PlanCalendarGridProps) => {
    const withMonth = mode === PLAN_CALENDAR_MODE.plan;
    return (
        <div className="max-h-[60vh] overflow-auto rounded-md border">
            <table className="w-full border-collapse">
                <thead className="sticky top-0 z-20 bg-popover text-[0.6875rem] text-muted-foreground">
                    <tr>
                        <th scope="col" className={PLAN_CALENDAR_NAME_CLASS}>
                            {T.employee}
                        </th>
                        {calendar.days.map(day => (
                            <th
                                key={day.day}
                                scope="col"
                                className={cn(
                                    PLAN_CALENDAR_CELL_CLASS.base,
                                    'font-normal',
                                    !day.working &&
                                        PLAN_CALENDAR_CELL_CLASS.offDay,
                                )}
                            >
                                <span className="block">
                                    {dayOfMonth(day.day)}
                                </span>
                                <span className="block">
                                    {weekdayOf(day.day)}
                                </span>
                            </th>
                        ))}
                        {withMonth && (
                            <th
                                scope="col"
                                className="border-l px-1 font-normal"
                            >
                                {T.monthPlan}
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {calendar.users.map(user => {
                        const name = nameOf(user.userId);
                        const monthPlan = calendarMonthPlan(user, code);
                        return (
                            <tr key={user.userId} className="border-t">
                                <th
                                    scope="row"
                                    className={PLAN_CALENDAR_NAME_CLASS}
                                    title={name}
                                >
                                    {name}
                                </th>
                                {calendarRowCells(calendar, user, code).map(
                                    cell => (
                                        <PlanCalendarCell
                                            key={cell.day}
                                            cell={cell}
                                            mode={mode}
                                            label={T.cellHint(
                                                name,
                                                formatPlanDay(cell.day),
                                            )}
                                            hint={markHint(
                                                cell.mark,
                                                reasonName,
                                            )}
                                            onOpen={() =>
                                                onOpen(user.userId, cell.day)
                                            }
                                        />
                                    ),
                                )}
                                {withMonth && (
                                    <td className="border-l px-1 text-right text-xs font-medium tabular-nums">
                                        {monthPlan === null
                                            ? '—'
                                            : formatPlanNumber(monthPlan)}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
