import { format, isValid, parseISO } from 'date-fns';

/** Мелкие подписи блока Google-таблицы: даты коротко, дни словом, секунды. */

/** День «yyyy-MM-dd» коротко «20.12»; не разбирается — как есть. */
export const dayLabel = (day: string): string => {
    const parsed = parseISO(day);
    return isValid(parsed) ? format(parsed, 'dd.MM') : day;
};

/** Дата и время ISO коротко «21.12 04:31»; не разбирается — null. */
export const dateTimeLabel = (iso: string | null): string | null => {
    if (!iso) return null;
    const parsed = parseISO(iso);
    return isValid(parsed) ? format(parsed, 'dd.MM HH:mm') : null;
};

/** «день / дня / дней» к числу. */
export const daysWord = (count: number): string => {
    const tens = Math.abs(count) % 100;
    const ones = tens % 10;
    if (tens >= 11 && tens <= 14) return 'дней';
    if (ones === 1) return 'день';
    if (ones >= 2 && ones <= 4) return 'дня';
    return 'дней';
};

/** Миллисекунды → секунды с одной цифрой после запятой: «1,9». */
export const secondsLabel = (ms: number): string =>
    (Math.max(0, ms) / 1000).toLocaleString('ru-RU', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });
