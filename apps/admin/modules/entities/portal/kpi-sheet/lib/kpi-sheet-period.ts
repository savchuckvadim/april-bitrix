import {
    differenceInCalendarDays,
    format,
    isValid,
    parseISO,
    subDays,
} from 'date-fns';
import {
    KPI_SHEET_ACTIONS_TEXT,
    KPI_SHEET_MIN_MONTH,
    KPI_SHEET_WRITE_MAX_DAYS,
} from '../consts/kpi-sheet.const';
import {
    KPI_SHEET_WRITE_MODE,
    type KpiSheetDayRange,
    type KpiSheetWriteMode,
    type KpiSheetWriteRequest,
} from '../model';

/**
 * Дни карточки: окно ночной записи (от «сегодня минус N» по вчера — так
 * его считает воркер) и оно же с запасом на часовой пояс портала,
 * проверка выбранных дат до запроса, тело запроса и месяц из поля выбора.
 */

const ISO_DAY = 'yyyy-MM-dd';
const P = KPI_SHEET_ACTIONS_TEXT.problems;

/** Сегодня «yyyy-MM-dd» (по часам браузера). */
export const isoToday = (today: Date): string => format(today, ISO_DAY);

/** Окно ночной записи: N прошлых дней, вчера включительно. */
export const nightWindow = (
    backfillDays: number,
    today: Date,
): KpiSheetDayRange => ({
    from: format(subDays(today, Math.max(1, backfillDays)), ISO_DAY),
    to: format(subDays(today, 1), ISO_DAY),
});

/**
 * Окно ночной записи с запасом в день с каждой стороны: воркер считает
 * «сегодня» по часам портала, браузер — по своим (портал в Иркутске
 * вечером по Москве уже живёт следующим днём, в Калининграде — ещё
 * прошлым). Сдвиг на день в любую сторону остаётся внутри.
 */
export const nightWindowWithSlack = (
    backfillDays: number,
    today: Date,
): KpiSheetDayRange => ({
    from: format(subDays(today, Math.max(1, backfillDays) + 1), ISO_DAY),
    to: format(today, ISO_DAY),
});

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Месяц из поля выбора: «yyyy-MM» от 2020-01 по текущий; иначе null
 * (недонабранный год «0020-12», месяц из будущего — не принимаются,
 * сервер такой период отклонил бы).
 */
export const acceptKpiSheetMonth = (
    value: string,
    today: Date,
): string | null => {
    if (!MONTH_PATTERN.test(value)) return null;
    if (value < KPI_SHEET_MIN_MONTH) return null;
    return value > format(today, 'yyyy-MM') ? null : value;
};

/** Дней в периоде включительно; даты не разбираются — null. */
const daysInRange = ({ from, to }: KpiSheetDayRange): number | null => {
    const start = parseISO(from);
    const end = parseISO(to);
    if (!isValid(start) || !isValid(end)) return null;
    return differenceInCalendarDays(end, start) + 1;
};

/**
 * Что не так с выбранными датами (текст для человека); всё хорошо — null.
 * Предел — как у ручки бэка: не шире 62 дней.
 */
export const writePeriodProblem = (
    range: KpiSheetDayRange,
    today: Date,
): string | null => {
    if (!range.from || !range.to) return P.empty;
    const days = daysInRange(range);
    if (days === null) return P.empty;
    if (range.from > range.to) return P.order;
    if (range.to > isoToday(today)) return P.future;
    const max = KPI_SHEET_WRITE_MAX_DAYS;
    return days > max ? P.tooWide(max) : null;
};

/** Значение переключателя → режим; непонятное — окно ночной записи. */
export const resolveWriteMode = (value: string): KpiSheetWriteMode =>
    value === KPI_SHEET_WRITE_MODE.dates
        ? KPI_SHEET_WRITE_MODE.dates
        : KPI_SHEET_WRITE_MODE.window;

/** Тело «Записать сейчас»: окно ночной записи — без дат. */
export const writeRequestOf = (
    domain: string,
    mode: KpiSheetWriteMode,
    range: KpiSheetDayRange,
): KpiSheetWriteRequest =>
    mode === KPI_SHEET_WRITE_MODE.dates
        ? { domain, from: range.from, to: range.to }
        : { domain };
