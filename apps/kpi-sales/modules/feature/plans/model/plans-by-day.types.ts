/**
 * Планы по дням (настройка портала `report_plans_by_day`): типы ручек
 * `kpi-report/plans/norms/*`, `days/*`, `overrides/*`, `period` и поля
 * `plans` ответа KPI-отчёта. Клиент ещё не сгенерирован — типы повторяют
 * DTO бэка (apps/kpi-report-sales/src/plans/by-day/dto) вручную. Код
 * показателя — строка: каталог планов на бэке шире сгенерированного.
 */

import type {
    PlanDayReason,
    PlanDayShare,
    PlanNormActingSource,
    PlanNormStatus,
    PlanNormUnit,
} from '../lib/plans-by-day.consts';

export type {
    PlanDayReason,
    PlanDayShare,
    PlanNormActingSource,
    PlanNormStatus,
    PlanNormUnit,
} from '../lib/plans-by-day.consts';

/** Версия нормы. */
export interface PlanNorm {
    id: string;
    /** null — норма «для всех». */
    userId: number | null;
    code: string;
    periodUnit: PlanNormUnit;
    value: number;
    /** YYYY-MM-DD; 2000-01-01 — «действует всегда» (перенос из полей). */
    validFrom: string;
    status: PlanNormStatus;
    /**
     * Для overridden — с какого дня (YYYY-MM-DD) действует общая норма,
     * перекрывающая эту личную; иначе null. Прежний сервер не присылает.
     */
    overriddenFrom?: string | null;
    createdBy: number | null;
    createdAt: string | null;
}

/** Показатель каталога для экрана норм. */
export interface PlanNormIndicator {
    code: string;
    defaultName: string;
    unit: string;
    /** План не уменьшают отсутствия (продажи, суммы, аванс). */
    absenceIndependent: boolean;
}

/** Какая норма действует у сотрудника по показателю сегодня. */
export interface PlanNormActing {
    userId: number;
    code: string;
    /** id действующей версии из norms; null — нормы нет. */
    normId: string | null;
    source: PlanNormActingSource;
}

export interface PlanNormsList {
    enabled: boolean;
    /** Сегодня портала (YYYY-MM-DD). */
    today: string;
    norms: PlanNorm[];
    /**
     * Что действует сегодня у сотрудников продаж (по показателям с
     * нормами). Прежний сервер не присылает.
     */
    acting?: PlanNormActing[];
    catalog: PlanNormIndicator[];
}

/**
 * Одна норма для всех с даты: исключения — кому оставить свою личную
 * (сотрудники из предпросмотра), будущие личные к удалению и что
 * показал предпросмотр — сервер сверит (нормы изменились — 409).
 */
export interface PlanCommonNormRequest {
    code: string;
    periodUnit: PlanNormUnit;
    value: number;
    validFrom: string;
    keepUserIds: number[];
    /** id версий из replaced предпросмотра. */
    expectedReplacedIds: string[];
    /** id версий из staysPersonal предпросмотра. */
    expectedStaysIds: string[];
    /** Будущие личные из staysPersonal — удалить. */
    deleteFutureIds: string[];
}

/** Ответ «одной нормы для всех»: общая версия, исключения, удалённые. */
export interface PlanCommonNormResponse {
    common: PlanNorm;
    kept: PlanNorm[];
    deleted: PlanNorm[];
    mirrorQueued: boolean;
}

/** Что сделает общая норма с даты. */
export interface PlanCommonNormPreview {
    validFrom: string;
    /** Личные нормы сотрудников продаж, которые общая заменит. */
    replaced: PlanNorm[];
    /** Скольких ещё (не из отделов продаж) — числом. */
    othersReplaced: number;
    /**
     * Личные нормы сотрудников продаж, которые останутся и после общей (с
     * той же или более поздней датой, включая будущие — их можно удалить).
     */
    staysPersonal: PlanNorm[];
    /** Сотрудники продаж без нормы на эту дату: получат план с неё. */
    newPlanUserIds: number[];
}

/**
 * Новая норма. Кому — одно из двух или ничего: `userId` (один сотрудник),
 * `userIds` (несколько — каждому своя личная норма; уникальные Bitrix id,
 * от 1 до 500) или ни того ни другого — норма «для всех». Вместе их сервер
 * не принимает.
 */
export interface PlanNormAddRequest {
    /** Один сотрудник: так личную норму понимает и прежняя версия сервера. */
    userId?: number;
    /** Несколько сотрудников. */
    userIds?: number[];
    code: string;
    periodUnit: PlanNormUnit;
    value: number;
    validFrom: string;
}

/** Ответ добавления нормы. */
export interface PlanNormAddResponse {
    /** Первая созданная версия (как и раньше). */
    norm: PlanNorm;
    /** Все созданные версии — по одной на сотрудника; прежний сервер не присылает. */
    norms?: PlanNorm[];
    /** Запись плана в поля сотрудников поставлена в очередь. */
    mirrorQueued: boolean;
}

/** Отметка дня сотрудника. */
export interface PlanDayMark {
    userId: number;
    day: string;
    share: number;
    reason: string | null;
    comment: string | null;
    updatedBy: number | null;
    updatedAt: string | null;
}

/** Правка числа плана показателя на дату. */
export interface PlanOverride {
    userId: number;
    day: string;
    code: string;
    value: number;
    comment: string | null;
    updatedBy: number | null;
    updatedAt: string | null;
}

export interface PlanCalendarDay {
    day: string;
    /** Рабочий ли день по графику портала (выходные и праздники — нет). */
    working: boolean;
}

/** План показателя сотрудника за месяц и по дням (null — не задан). */
export interface PlanCalendarCode {
    code: string;
    plan: number | null;
    days: (number | null)[];
}

export interface PlanCalendarUser {
    userId: number;
    marks: PlanDayMark[];
    overrides: PlanOverride[];
    plans: PlanCalendarCode[];
}

export interface PlanDayReasonOption {
    code: string;
    name: string;
}

export interface PlanCalendar {
    enabled: boolean;
    month: string;
    days: PlanCalendarDay[];
    users: PlanCalendarUser[];
    reasons: PlanDayReasonOption[];
}

export interface PlanDaySaveRequest {
    userId: number;
    day: string;
    share: PlanDayShare;
    reason: PlanDayReason | null;
    comment: string | null;
}

export interface PlanOverrideSaveRequest {
    userId: number;
    day: string;
    code: string;
    value: number;
    comment: string | null;
}

/** План периода: сотрудник × показатель (поле `plans` отчёта и ручка period). */
export interface PlanPeriodPlans {
    from: string;
    to: string;
    users: {
        userId: number;
        values: { code: string; plan: number | null }[];
    }[];
}

export interface PlanPeriodResponse {
    enabled: boolean;
    plans?: PlanPeriodPlans;
}

/**
 * Ответ «Записать планы в поля сейчас»: задача зеркала в очереди (или уже
 * ждала); false — очередь недоступна, поля обновятся ночью.
 */
export interface PlanMirrorRunResponse {
    queued: boolean;
}

/** Готовые планы периода в сторе: userId → код → план (null — не задан). */
export type ReadyPlansByUser = Readonly<
    Record<number, Readonly<Record<string, number | null>>>
>;

/** Дозапрос готовых планов сотрудника (ручка period): идёт или упал. */
export type ReadyPlansStatus = 'loading' | 'failed';

/** Дозапросы готовых планов периода: userId → идёт или упал. */
export type ReadyPlansStatusByUser = Readonly<Record<number, ReadyPlansStatus>>;
