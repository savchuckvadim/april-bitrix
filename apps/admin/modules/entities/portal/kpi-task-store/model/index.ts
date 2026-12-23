/**
 * Хранилище задач группы обзвона (бэк admin: `admin/kpi-task-store/*`,
 * только SUPER_USER). Сгенерированный клиент ручек ещё не знает — типы
 * повторяют DTO бэка (libs/kpi-task-store/src/admin/dto) вручную.
 */

/** Режим портала — настройка `report_task_store_mode`. */
export const KPI_TASK_STORE_MODE = {
    off: 'off',
    shadow: 'shadow',
    on: 'on',
} as const;
export type KpiTaskStoreMode =
    (typeof KPI_TASK_STORE_MODE)[keyof typeof KPI_TASK_STORE_MODE];

/** Итог последнего прохода загрузки. */
export const KPI_TASK_SYNC_STATUS = {
    ok: 'ok',
    error: 'error',
    /** Проход идёт или оборвался, не дойдя до конца. */
    loading: 'loading',
} as const;
export type KpiTaskSyncStatus =
    (typeof KPI_TASK_SYNC_STATUS)[keyof typeof KPI_TASK_SYNC_STATUS];

/** Что перечитать: всё или только открытые. */
export const KPI_TASK_STORE_RELOAD_SCOPE = {
    full: 'full',
    open: 'open',
} as const;
export type KpiTaskStoreReloadScope =
    (typeof KPI_TASK_STORE_RELOAD_SCOPE)[keyof typeof KPI_TASK_STORE_RELOAD_SCOPE];

/** Вид прохода в очереди. */
export const KPI_TASK_STORE_JOB_KIND = {
    delta: 'delta',
    openReload: 'open-reload',
    fullReload: 'full-reload',
} as const;
export type KpiTaskStoreJobKind =
    (typeof KPI_TASK_STORE_JOB_KIND)[keyof typeof KPI_TASK_STORE_JOB_KIND];

/** Поставлена ли перечитка. */
export const KPI_TASK_STORE_RELOAD_STATUS = {
    queued: 'queued',
    alreadyRunning: 'already-running',
} as const;
export type KpiTaskStoreReloadStatus =
    (typeof KPI_TASK_STORE_RELOAD_STATUS)[keyof typeof KPI_TASK_STORE_RELOAD_STATUS];

/** Строка состояния загрузки задач портала. Даты — ISO UTC. */
export interface KpiTaskStoreSync {
    /** Для какой группы обзвона загружено. */
    groupId: number | null;
    /** До какого времени изменения задач дочитано. */
    cursorChangedAt: string | null;
    /** Последняя удачная полная перечитка. */
    fullLoadedAt: string | null;
    /** Последняя удачная ночная перечитка открытых. */
    openReloadedAt: string | null;
    /** Последняя удачная дочитка. */
    deltaAt: string | null;
    status: KpiTaskSyncStatus;
    /** Строк задач после последнего удачного прохода. */
    rowsCount: number;
    /** Текст ошибки последнего прохода. */
    error: string | null;
    /** Когда строку писали последний раз (начало или конец прохода). */
    updatedAt: string | null;
}

/** Ответ GET admin/kpi-task-store/status. */
export interface KpiTaskStoreStatus {
    domain: string;
    mode: KpiTaskStoreMode;
    /** Интервал дочитки в рабочее время, минут. */
    refreshIntervalMin: number;
    /** Загрузки ещё не было — null. */
    sync: KpiTaskStoreSync | null;
    /** Строк задач в базе сейчас. */
    rows: number;
    /** Из них открытых. */
    open: number;
    /** Из открытых — со сроком раньше checkedAt. */
    overdueNow: number;
    /** Момент ответа, ISO. */
    checkedAt: string;
}

/** Тело POST admin/kpi-task-store/reload. */
export interface KpiTaskStoreReloadRequest {
    domain: string;
    scope: KpiTaskStoreReloadScope;
}

/** Ответ POST admin/kpi-task-store/reload. */
export interface KpiTaskStoreReloadResult {
    domain: string;
    scope: KpiTaskStoreReloadScope;
    kind: KpiTaskStoreJobKind;
    status: KpiTaskStoreReloadStatus;
    /** Пояснение сервера для человека. */
    message: string;
    jobId: string | null;
}
