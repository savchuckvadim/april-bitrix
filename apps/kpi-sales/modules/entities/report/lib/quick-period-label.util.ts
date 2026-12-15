import {
    format,
    isSameDay,
    isSameMonth,
    isSameYear,
    parseISO,
    subDays,
} from 'date-fns';
import { ru } from 'date-fns/locale';
import {
    EReportDateMode,
    type ReportPeriod,
} from '../model/types/report/report-type';

/**
 * Подпись периода у быстрых периодов в шапке отчёта: «Сегодня, 15 декабря»,
 * «8–14 декабря 2026», «Декабрь 2026»; у диапазона — «1 – 15 декабря 2026».
 */

const DAY_MONTH = 'd MMMM';
const DAY_MONTH_YEAR = 'd MMMM yyyy';

const fmt = (date: Date, pattern: string): string =>
    format(date, pattern, { locale: ru });

const capitalize = (text: string): string =>
    text ? `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}` : text;

const dayLabel = (day: Date, today: Date): string => {
    if (isSameDay(day, today)) return `Сегодня, ${fmt(day, DAY_MONTH)}`;
    if (isSameDay(day, subDays(today, 1)))
        return `Вчера, ${fmt(day, DAY_MONTH)}`;
    return `${fmt(day, 'EEEEEE')}, ${fmt(day, DAY_MONTH_YEAR)}`;
};

/** Два дня периода одной строкой без повторов месяца и года. */
export const spanLabel = (from: Date, to: Date): string => {
    if (isSameDay(from, to)) return fmt(from, DAY_MONTH_YEAR);
    if (isSameMonth(from, to))
        return `${fmt(from, 'd')}–${fmt(to, DAY_MONTH_YEAR)}`;
    if (isSameYear(from, to))
        return `${fmt(from, DAY_MONTH)} – ${fmt(to, DAY_MONTH_YEAR)}`;
    return `${fmt(from, DAY_MONTH_YEAR)} – ${fmt(to, DAY_MONTH_YEAR)}`;
};

const uncapitalize = (text: string): string =>
    text ? `${text[0]?.toLowerCase() ?? ''}${text.slice(1)}` : text;

/** Подпись периода отчёта; пустые даты — пустая строка. */
export const quickPeriodLabel = (
    period: Pick<ReportPeriod, 'mode'> & { from: string; to: string },
    today: Date,
): string => {
    if (!period.from || !period.to) return '';
    const from = parseISO(period.from);
    const to = parseISO(period.to);
    switch (period.mode) {
        case EReportDateMode.TODAY:
            return dayLabel(from, today);
        case EReportDateMode.MONTH:
            return capitalize(fmt(from, 'LLLL yyyy'));
        default:
            return spanLabel(from, to);
    }
};

/**
 * Подпись периода внутри фразы («Сейчас открыт: ноябрь 2026»): та же, что
 * в шапке, но со строчной буквы.
 */
export const quickPeriodInlineLabel = (
    period: Pick<ReportPeriod, 'mode'> & { from: string; to: string },
    today: Date,
): string => uncapitalize(quickPeriodLabel(period, today));
