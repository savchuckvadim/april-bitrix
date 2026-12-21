import {
    differenceInCalendarDays,
    format,
    isValid,
    parseISO,
    subDays,
} from 'date-fns';
import {
    KPI_SHEET_ACTIONS_TEXT,
    KPI_SHEET_WRITE_MAX_DAYS,
} from '../consts/kpi-sheet.const';
import {
    KPI_SHEET_WRITE_MODE,
    type KpiSheetDayRange,
    type KpiSheetWriteMode,
    type KpiSheetWriteRequest,
} from '../model';

/**
 * Дни «Записать сейчас»: окно ночной записи (от «сегодня минус N» по
 * вчера — так его считает воркер), проверка выбранных дат до запроса и
 * тело запроса.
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
