import {
    kpiBreakdownBucketOf,
    kpiBreakdownTagOf,
    type KpiClientTypeBucket,
} from '@/modules/shared/lib/kpi-breakdown-codes.util';

/**
 * Оттенок цвета подколонки: тот же цвет, что у базовой колонки, но
 * прозрачнее — подколонка «в т. ч.» читается частью своей базы. Признак —
 * чуть светлее базы; разрез по типу клиента — ещё светлее, по корзине своя
 * доля, чтобы «бюджет / коммерсы / прочие» рядом не сливались. Разрез
 * подколонки признака — доля признака, умноженная на долю корзины.
 */

/** Доля непрозрачности подколонки признака относительно базы. */
export const TAG_SHADE_FACTOR = 0.7;

/**
 * Доли непрозрачности корзин разреза по типу клиента относительно базы.
 * «Тип не задан» стоит на месте «прочих» (настройка «в коммерцию») — тот же
 * оттенок: рядом они не встречаются.
 */
export const CLIENT_TYPE_SHADE_FACTORS: Readonly<Record<KpiClientTypeBucket, number>> = {
    state: 0.55,
    commerc: 0.42,
    other: 0.3,
    unset: 0.3,
};

/** Доля непрозрачности подколонки по её коду; у обычной колонки — 1. */
export const breakdownShadeFactor = (code: string): number => {
    const tagFactor = kpiBreakdownTagOf(code) === null ? 1 : TAG_SHADE_FACTOR;
    const bucket = kpiBreakdownBucketOf(code);
    const bucketFactor = bucket === null ? 1 : CLIENT_TYPE_SHADE_FACTORS[bucket];
    return tagFactor * bucketFactor;
};

const RGB_PATTERN =
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/;

const roundAlpha = (value: number): number => Math.round(value * 100) / 100;

/**
 * Цвет `rgb(…)`/`rgba(…)` с непрозрачностью, умноженной на долю. Другой
 * формат (hex, имя) не разбирается — цвет как есть: подколонка останется
 * цветом базы, но без чужого цвета.
 */
export const shadeColor = (color: string, factor: number): string => {
    if (factor === 1) return color;
    const match = RGB_PATTERN.exec(color.trim());
    if (!match) return color;
    const [, r, g, b, alpha] = match;
    const base = alpha === undefined ? 1 : Number(alpha);
    return `rgba(${r}, ${g}, ${b}, ${roundAlpha(base * factor)})`;
};
