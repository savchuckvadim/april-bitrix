/**
 * Хранилище показателей KPI по дням (бэк admin: `admin/kpi-day-store/*`,
 * только SUPER_USER). Сгенерированный клиент ручек ещё не знает — типы
 * повторяют DTO бэка (libs/kpi-day-store/src/admin/dto) вручную.
 */

/** Состояние дня: загружен целиком, ошибка загрузки, ещё не загружался. */
export const KPI_DAY_STATUS = {
    ok: 'ok',
    error: 'error',
    missing: 'missing',
} as const;
export type KpiDayStatus = (typeof KPI_DAY_STATUS)[keyof typeof KPI_DAY_STATUS];

/** Итог сверки отчёта из Битрикса и счёта из хранилища за день. */
export interface KpiDayStoreCheck {
    checkedAt: string;
    from: string;
    to: string;
    /** Пар «сотрудник × колонка» совпало. */
    matched: number;
    /** Из совпавших — ненулевых. */
    matchedNonZero: number;
    /** Пар разошлось. */
    mismatched: number;
    /** Пар не сравнивалось. */
    skipped: number;
    notes: string[];
    /** Первые расхождения строками. */
    sample: string[];
}

/** Состояние одного дня одного источника. */
export interface KpiDayStoreDay {
    /** День YYYY-MM-DD по местному времени портала. */
    day: string;
    status: KpiDayStatus;
    /** Записей «ОП KPI» (у звонков — звонков) за день в хранилище. */
    rowsCount: number;
    syncedAt: string | null;
    closed: boolean;
    closedAt: string | null;
    error: string | null;
    /** Итог сверки; у звонков — всегда null. */
    check: KpiDayStoreCheck | null;
}

/** Сводка по дням диапазона. */
export interface KpiDayStoreSummary {
    ok: number;
    error: number;
    missing: number;
    closed: number;
    rows: number;
}

/** Дни одного источника. */
export interface KpiDayStoreSource {
    summary: KpiDayStoreSummary;
    days: KpiDayStoreDay[];
}

/** Ответ GET admin/kpi-day-store/status: записи «ОП KPI» и (с этапа 1б) звонки. */
export interface KpiDayStoreStatus extends KpiDayStoreSource {
    domain: string;
    from: string;
    to: string;
    /** Телефония по часам; старый бэк поля не отдаёт. */
    calls?: KpiDayStoreSource;
}

/** Ответ backfill / resync: поставлена ли цепочка месяцев. */
export const KPI_DAY_STORE_JOBS_STATUS = {
    queued: 'queued',
    alreadyRunning: 'already-running',
} as const;
export type KpiDayStoreJobsStatus =
    (typeof KPI_DAY_STORE_JOBS_STATUS)[keyof typeof KPI_DAY_STORE_JOBS_STATUS];

export interface KpiDayStoreJobsResult {
    domain: string;
    from: string;
    to: string;
    status: KpiDayStoreJobsStatus;
    /** Пояснение сервера для человека. */
    message: string;
    months: { from: string; to: string }[];
    jobId: string | null;
}

/** Портал и период в днях (YYYY-MM-DD включительно). */
export interface KpiDayStorePeriod {
    domain: string;
    from: string;
    to: string;
}

export interface KpiDayStoreResyncRequest extends KpiDayStorePeriod {
    /** Записать, даже если Битрикс отдал пусто или резко меньше. */
    force?: boolean;
}

/** Режим хранилища — значение настройки портала `report_day_store_mode`. */
export const KPI_DAY_STORE_MODE = {
    off: 'off',
    shadow: 'shadow',
    on: 'on',
} as const;
export type KpiDayStoreMode =
    (typeof KPI_DAY_STORE_MODE)[keyof typeof KPI_DAY_STORE_MODE];
