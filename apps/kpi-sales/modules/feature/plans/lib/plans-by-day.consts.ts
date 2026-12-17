/**
 * Коды планов по дням (как у бэка: plans/by-day/constants/plan-days.const):
 * сроки норм, состояния версий, доли дня, причины отметки дня; адреса ручек.
 */

/** Срок нормы: на какой период задано значение. */
export const PLAN_NORM_UNITS = [
    'day',
    'week',
    'month',
    'quarter',
    'year',
] as const;
export type PlanNormUnit = (typeof PLAN_NORM_UNITS)[number];

/** «Кому» новой нормы: всем сотрудникам или выбранным. */
export const PLAN_NORM_RECIPIENTS = {
    all: 'all',
    selected: 'selected',
} as const;
export type PlanNormRecipients =
    (typeof PLAN_NORM_RECIPIENTS)[keyof typeof PLAN_NORM_RECIPIENTS];

/**
 * Состояние версии нормы на сегодня портала. overridden — личная версия,
 * которую сегодня перекрывает общая норма показателя, начавшая действовать
 * позже неё (дата начала общей — в overriddenFrom).
 */
export const PLAN_NORM_STATUS = {
    active: 'active',
    superseded: 'superseded',
    future: 'future',
    overridden: 'overridden',
} as const;
export type PlanNormStatus =
    (typeof PLAN_NORM_STATUS)[keyof typeof PLAN_NORM_STATUS];

/**
 * Откуда норма сотрудника сегодня: своя личная (важнее общей —
 * «исключение»), норма «для всех» или нормы нет.
 */
export const PLAN_NORM_ACTING_SOURCE = {
    personal: 'personal',
    common: 'common',
    none: 'none',
} as const;
export type PlanNormActingSource =
    (typeof PLAN_NORM_ACTING_SOURCE)[keyof typeof PLAN_NORM_ACTING_SOURCE];

/** Срок «одной нормы для всех» по умолчанию — переход на нормы по дням. */
export const PLAN_COMMON_NORM_DEFAULT_UNIT = 'day' satisfies PlanNormUnit;

/** Доля рабочего дня: не было, полдня, был. */
export const PLAN_DAY_SHARES = [1, 0.5, 0] as const;
export type PlanDayShare = (typeof PLAN_DAY_SHARES)[number];

/** Причина отметки дня (коды бэка). */
export const PLAN_DAY_REASONS = [
    'sick',
    'vacation',
    'training',
    'business_trip',
    'day_off',
    'other',
] as const;
export type PlanDayReason = (typeof PLAN_DAY_REASONS)[number];

/** Ручки планов по дням (сессия портала, общий конверт снимает customAxios). */
export const PLANS_BY_DAY_URL = {
    normsList: '/api/kpi-report/plans/norms/list',
    normsAdd: '/api/kpi-report/plans/norms/add',
    normsDelete: '/api/kpi-report/plans/norms/delete',
    normsApplyCommon: '/api/kpi-report/plans/norms/apply-common',
    normsApplyCommonPreview: '/api/kpi-report/plans/norms/apply-common/preview',
    calendar: '/api/kpi-report/plans/days/calendar',
    daySave: '/api/kpi-report/plans/days/save',
    overrideSave: '/api/kpi-report/plans/overrides/save',
    overrideDelete: '/api/kpi-report/plans/overrides/delete',
    period: '/api/kpi-report/plans/period',
    mirrorRun: '/api/kpi-report/plans/mirror/run',
} as const;

/** Статусы ответов ручек планов, на которые у экрана свой текст. */
export const PLANS_HTTP_STATUS = {
    /** Сессия портала не подтвердилась (новые ручки проверяют её всегда). */
    unauthorized: 401,
    /** Нет права или сотрудник вне периметра. */
    forbidden: 403,
} as const;

/** «Действует всегда»: дата версий, перенесённых из полей пользователя. */
export const PLAN_NORMS_BEGINNING = '2000-01-01';

/**
 * Самая ранняя дата «одной нормы для всех» — день после «всегда»: с
 * PLAN_NORMS_BEGINNING действуют перенесённые личные нормы, а при одной
 * дате важнее личная — общая никого бы не заменила (бэк: 400).
 */
export const PLAN_COMMON_NORM_DAY_MIN = '2000-01-02';

/**
 * Подсказка «сделать одной нормой для всех» — когда одинаковая личная
 * норма действует хотя бы у стольких сотрудников.
 */
export const PLAN_COMMON_NORM_SUGGEST_MIN = 2;

/** Сколько периодов готовых планов держим в сторе. */
export const READY_PLANS_CACHE_LIMIT = 12;

/** Сотрудников в одном запросе плана (предел бэка). */
export const PLANS_PERIOD_MAX_USERS = 500;

/**
 * Пауза перед дозапросом готовых планов: ответ отчёта обычно приносит их
 * сам, а за это время смена периода или пересчёт отменит лишний запрос.
 */
export const READY_PLANS_ENSURE_DELAY_MS = 800;

/**
 * Упавший дозапрос готовых планов сотрудника повторяется не чаще раза в
 * это время (отметка попытки — в сторе, не в компоненте): секция,
 * которая то появляется, то пропадает, не гоняет ручку по кругу.
 */
export const READY_PLANS_RETRY_COOLDOWN_MS = 30_000;

/** На что смотреть в календаре: отметки дней или план дня по показателю. */
export const PLAN_CALENDAR_MODE = {
    marks: 'marks',
    plan: 'plan',
} as const;
export type PlanCalendarMode =
    (typeof PLAN_CALENDAR_MODE)[keyof typeof PLAN_CALENDAR_MODE];
