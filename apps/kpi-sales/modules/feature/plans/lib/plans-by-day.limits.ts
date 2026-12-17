/**
 * Пределы ручек планов по дням — те же числа, что у бэка
 * (apps/kpi-report-sales/src/plans/by-day): constants/plan-days.const —
 * PLAN_NORM_VALUE_MAX, PLAN_VALUE_MAX, PLAN_DAY_TEXT_LIMITS; userIds новой
 * нормы — от 1 до 500;
 * dto/plan-days-common.dto — PLAN_MONTH_PATTERN и PLAN_DAY_PATTERN (годы
 * 2000–2100). Фронт проверяет их до запроса: иначе сервер ответит 400.
 */
export const PLAN_LIMITS = {
    /** Значение нормы на срок: потолок integer-поля плана (2³¹ − 1). */
    normValueMax: 2_147_483_647,
    /** Число правки плана на день: DECIMAL(14,2) — 12 знаков до запятой. */
    overrideValueMax: 999_999_999_999.99,
    /** Знаков после запятой у значения нормы и правки. */
    valueFractionDigits: 2,
    /** Длина комментария отметки дня. */
    dayComment: 1000,
    /** Длина комментария правки плана на день. */
    overrideComment: 255,
    /** Сотрудников в одной новой норме (userIds ручки добавления: 1–500). */
    normUsersMax: 500,
    /** Первый и последний год месяца календаря и даты «действует с». */
    yearMin: 2000,
    yearMax: 2100,
} as const;

/** Границы поля месяца (input type="month"). */
export const PLAN_MONTH_MIN = `${PLAN_LIMITS.yearMin}-01`;
export const PLAN_MONTH_MAX = `${PLAN_LIMITS.yearMax}-12`;

/** Границы поля даты (input type="date"). */
export const PLAN_DAY_MIN = `${PLAN_LIMITS.yearMin}-01-01`;
export const PLAN_DAY_MAX = `${PLAN_LIMITS.yearMax}-12-31`;

/**
 * Самая длинная запись значения до предела: цифры целой части, запятая и
 * сотые — maxLength поля ввода.
 */
export const planValueInputLength = (max: number): number =>
    String(Math.trunc(max)).length + 1 + PLAN_LIMITS.valueFractionDigits;
