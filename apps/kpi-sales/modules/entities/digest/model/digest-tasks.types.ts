/**
 * Задачи Битрикса в дневном дайджесте — локальные типы до перегенерации
 * orval-клиента. Зеркало контракта бэка
 * (back/apps/kpi-report-sales/src/digest/dto/digest-tasks.dto.ts,
 * digest-task-row.dto.ts, digest-tasks-list.dto.ts и
 * constants/digest-tasks.const.ts). После `pnpm generate` правка сводится к
 * замене этих описаний алиасами generated DTO в model/index.ts.
 */

/** Колонки задач дня: «С утра», «Хоть раз за день», «Сейчас на день», «Закрыто за день». */
export const DIGEST_TASK_METRICS = ['morning', 'ever', 'now', 'closed'] as const;
export type DigestTaskMetric = (typeof DIGEST_TASK_METRICS)[number];

/** Разбивки колонок для списка за числом: `<колонка>:<часть>` (поле part ручки). */
export const DIGEST_TASK_PARTS = [
    'morning:night',
    'ever:morning',
    'ever:addedCreated',
    'ever:addedMovedIn',
    'ever:beforeStart',
    'ever:movedAway',
    'now:closedInDay',
    'now:closedLater',
    'now:open',
    'closed:inDay',
    'closed:overdue',
    'closed:future',
    'closed:noDeadline',
] as const;
export type DigestTaskPart = (typeof DIGEST_TASK_PARTS)[number];

/** «С утра»: стояли на день к началу рабочего дня. */
export interface DigestTasksMorning {
    total: number;
    /** Из них поставлены ночью/до начала рабочего дня. */
    night: number;
}

/** «Хоть раз за день» с разбивкой, как задача попала в день. */
export interface DigestTasksEver {
    total: number;
    morning: number;
    addedCreated: number;
    addedMovedIn: number;
    beforeStart: number;
    /** «Уехали» на другие дни; пересекается с частями выше. */
    movedAway: number;
}

/** «Сейчас на день» с разбивкой по закрытию. */
export interface DigestTasksNow {
    total: number;
    closedInDay: number;
    closedLater: number;
    open: number;
}

/** «Закрыто за день» с разбивкой по сроку. */
export interface DigestTasksClosed {
    total: number;
    inDay: number;
    overdue: number;
    future: number;
    noDeadline: number;
}

/** Числа по задачам дня (сотрудник или сводка). */
export interface DigestTasksCounters {
    /** null — сегодняшний рабочий день ещё не начался. */
    morning: DigestTasksMorning | null;
    ever: DigestTasksEver;
    now: DigestTasksNow;
    closed: DigestTasksClosed;
}

/** Метаданные подсчёта задач дня у отчёта. */
export interface DigestTasksMeta {
    /** Задачи в дайджесте включены на портале. */
    enabled: boolean;
    /** Начало рабочего дня (граница «С утра»), ISO; null — не считались. */
    dayStart: string | null;
    /** Когда посчитаны задачи, ISO; null — не считались. */
    computedAt: string | null;
    /** История/выгрузка обрезаны предохранителем (текст — в warnings). */
    truncated: boolean;
}

/** В каких колонках дня стоит задача. */
export interface DigestTaskFlags {
    morning: boolean;
    morningNight: boolean;
    ever: boolean;
    movedAway: boolean;
    now: boolean;
    closed: boolean;
}

/** Задача в списке за числом. */
export interface DigestTaskRow {
    id: number;
    title: string;
    /** Ссылка на задачу в Битриксе. */
    url: string;
    responsibleId: number;
    createdAt: string | null;
    deadlineNow: string | null;
    /** Срок в начале рабочего дня; null — тогда не была открыта или срока не было. */
    deadlineAtStart: string | null;
    closedAt: string | null;
    closed: boolean;
    flags: DigestTaskFlags;
    everKind: 'morning' | 'addedCreated' | 'addedMovedIn' | 'beforeStart' | null;
    nowKind: 'closedInDay' | 'closedLater' | 'open' | null;
    closedKind: 'inDay' | 'overdue' | 'future' | 'noDeadline' | null;
    /** Привязки к CRM как в Битриксе: D_ — сделка, CO_ — компания, L_ — лид, C_ — контакт. */
    crm: string[];
}

/** Запрос списка задач за числом (POST /api/kpi-report/digest/tasks). */
export interface DigestTasksListRequest {
    domain: string;
    date: string;
    userId: number;
    metric: DigestTaskMetric;
    part?: DigestTaskPart;
    page?: number;
    pageSize?: number;
}

/** Страница списка задач за числом. */
export interface DigestTasksListResponse {
    rows: DigestTaskRow[];
    total: number;
    page: number;
    pageSize: number;
    computedAt: string;
    dayStart: string;
    morningKnown: boolean;
    truncated: boolean;
}
