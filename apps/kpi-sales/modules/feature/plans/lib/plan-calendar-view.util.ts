import type {
    PlanCalendar,
    PlanCalendarUser,
    PlanDayMark,
    PlanOverride,
} from '../model/plans-by-day.types';
import { PLAN_DAY_SHARE_MARKS } from './plans-by-day.texts';

/**
 * Календарь планов месяца для экрана: клетка «сотрудник × день» — отметка
 * дня (полдня / не было), правка и план дня по выбранному показателю.
 */

export interface PlanCalendarCellView {
    day: string;
    working: boolean;
    mark: PlanDayMark | null;
    /** Значок доли дня: «½», «✕» или пусто (был). */
    shareMark: string;
    /** Правка по выбранному показателю. */
    override: PlanOverride | null;
    /** План дня по выбранному показателю (null — не задан). */
    plan: number | null;
}

/** Значок доли дня. */
export const shareMarkOf = (share: number | null | undefined): string => {
    if (share === 0) return PLAN_DAY_SHARE_MARKS.none;
    if (share === 0.5) return PLAN_DAY_SHARE_MARKS.half;
    return '';
};

/** Клетки сотрудника по дням месяца для выбранного показателя. */
export const calendarRowCells = (
    calendar: Pick<PlanCalendar, 'days'>,
    user: PlanCalendarUser,
    code: string | null,
): PlanCalendarCellView[] => {
    const marks = new Map(user.marks.map(mark => [mark.day, mark]));
    const overrides = new Map(
        user.overrides
            .filter(item => item.code === code)
            .map(item => [item.day, item]),
    );
    const plans = user.plans.find(item => item.code === code)?.days ?? [];
    return calendar.days.map((day, index) => {
        const mark = marks.get(day.day) ?? null;
        return {
            day: day.day,
            working: day.working,
            mark,
            shareMark: shareMarkOf(mark?.share),
            override: overrides.get(day.day) ?? null,
            plan: plans[index] ?? null,
        };
    });
};

/** План сотрудника по показателю за месяц (null — не задан). */
export const calendarMonthPlan = (
    user: PlanCalendarUser,
    code: string | null,
): number | null => user.plans.find(item => item.code === code)?.plan ?? null;

/** Число дня месяца из YYYY-MM-DD. */
export const dayOfMonth = (day: string): number => Number(day.slice(8, 10));

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'] as const;

/** День недели коротко («пн») — по календарной дате, без часовых поясов. */
export const weekdayOf = (day: string): string => {
    const [year, month, date] = day.split('-').map(Number);
    if (!year || !month || !date) return '';
    return (
        WEEKDAYS[new Date(Date.UTC(year, month - 1, date)).getUTCDay()] ?? ''
    );
};

/** Месяц YYYY-MM дня YYYY-MM-DD. */
export const monthOfDay = (day: string): string => day.slice(0, 7);
