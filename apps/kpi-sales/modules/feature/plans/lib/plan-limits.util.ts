import { PLAN_LIMITS } from './plans-by-day.limits';

/**
 * Проверки ввода планов по дням до запроса — по пределам бэка
 * (plans-by-day.limits): значение, длина комментария, месяц и дата в
 * 2000–2100 годах. Не прошло — человек видит текст, запрос не уходит.
 */

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DAY_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const inPlanYears = (year: number): boolean =>
    year >= PLAN_LIMITS.yearMin && year <= PLAN_LIMITS.yearMax;

/** Месяц YYYY-MM в 2000–2100 годах (PLAN_MONTH_PATTERN бэка). */
export const isPlanMonth = (value: string): boolean => {
    const match = MONTH_PATTERN.exec(value);
    return match !== null && inPlanYears(Number(match[1]));
};

/**
 * День YYYY-MM-DD в 2000–2100 годах, и такой день есть в календаре
 * (30 февраля — нет; бэк сверяет так же — IsISO8601 strict).
 */
export const isPlanDay = (value: string): boolean => {
    const match = DAY_PATTERN.exec(value);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!inPlanYears(year)) return false;
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

const FRACTION_SCALE = 10 ** PLAN_LIMITS.valueFractionDigits;

/**
 * Значение нормы или правки из ввода: число от 0 до max (запятая — как
 * точка), округлённое до сотых. Пусто, не число, меньше нуля или больше
 * предела — null.
 */
export const parsePlanValue = (raw: string, max: number): number | null => {
    const text = raw.trim();
    if (text === '') return null;
    const value = Number(text.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0) return null;
    const rounded = Math.round(value * FRACTION_SCALE) / FRACTION_SCALE;
    return rounded <= max ? rounded : null;
};

/**
 * Комментарий длиннее предела (без пробелов по краям) — текст ошибки,
 * иначе null.
 */
export const planCommentError = (
    raw: string,
    maxLength: number,
    error: string,
): string | null => (raw.trim().length > maxLength ? error : null);
