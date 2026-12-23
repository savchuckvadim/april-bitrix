/**
 * Фикстуры отчёта дня для тестов дайджеста по частям: итог (все разделы
 * готовы) и промежуточные ответы после основы и после задач — как их
 * собирает бэк (digest-stage.util.ts: чего нет — null, раздел pending,
 * summary.usersCount null, пока считаются задачи).
 */
import type {
    DigestCount,
    DigestEmployee,
    DigestPresentations,
    DigestReport,
    DigestSections,
    DigestTasksCounters,
} from '../model';

export const DAY = '2026-12-23';

export const count = (total: number): DigestCount => ({
    total,
    byType: total ? { xo: total } : {},
});

export const tasksOf = (now: number): DigestTasksCounters => ({
    morning: { total: now, night: 0 },
    ever: { total: now, morning: now, addedCreated: 0, addedMovedIn: 0, beforeStart: 0, movedAway: 0 },
    now: { total: now, closedInDay: 0, closedLater: 0, open: now },
    closed: { total: 0, inDay: 0, overdue: 0, future: 0, noDeadline: 0 },
});

const employee = (
    userId: number,
    done: number,
    tasks: DigestTasksCounters | null,
    expired: number,
): DigestEmployee => ({
    userId,
    name: `Сотр ${userId}`,
    plannedAtStart: count(done),
    planned: count(0),
    plannedBeyond: count(0),
    done: count(done),
    notHeld: count(0),
    postponed: count(0),
    expired: count(expired),
    documents: count(0),
    sales: 0,
    refusals: 0,
    noresultReasons: {},
    calls: null,
    records: [],
    plannedAtStartRecords: [],
    tasks,
});

export const presentationsOf = (sales: number): DigestPresentations => ({
    items: [],
    sales: Array.from({ length: sales }, () => ({}) as DigestPresentations['sales'][number]),
    truncated: false,
});

interface ReportOptions {
    generatedAt?: string;
    dataAsOf?: string | null;
    /** Число «сделано» у каждого сотрудника (основа). */
    done?: number;
    /** «Сейчас на день» у каждого (задачи); null — задачи не посчитаны. */
    tasksNow?: number | null;
    /** Продаж в разделе презентаций; null — раздела нет. */
    sales?: number | null;
    usersCount?: number | null;
    sections?: DigestSections;
}

/** Отчёт дня на двух сотрудников (1 и 2). */
export const digestReport = (options: ReportOptions = {}): DigestReport => {
    const done = options.done ?? 3;
    const tasksNow = options.tasksNow === undefined ? 4 : options.tasksNow;
    const tasks = tasksNow === null ? null : tasksOf(tasksNow);
    const expired = tasksNow === null ? 0 : 1;
    const sales = options.sales === undefined ? 1 : options.sales;
    return {
        period: { kind: 'day', from: DAY, to: DAY },
        generatedAt: options.generatedAt ?? '2026-12-23T09:00:00.000Z',
        dataAsOf: options.dataAsOf ?? null,
        catalog: { types: [], actions: [], noresultReasons: [] },
        listId: '29',
        employees: [employee(1, done, tasks, expired), employee(2, done, tasks, expired)],
        summary: {
            usersCount: options.usersCount === undefined ? 3 : options.usersCount,
            totals: employee(0, done * 2, null, expired * 2),
            calls: null,
            callsUsersCount: 0,
            tasks,
        },
        warnings: [],
        truncated: false,
        presentations: sales === null ? null : presentationsOf(sales),
        tasksMeta: { enabled: true, dayStart: null, computedAt: null, truncated: false },
        sections: options.sections ?? { tasks: 'ready', presentations: 'ready' },
    };
};

/** Промежуточный после основы: задачи и презентации ещё считаются. */
export const partialAfterBase = (options: ReportOptions = {}): DigestReport =>
    digestReport({
        tasksNow: null,
        sales: null,
        usersCount: null,
        sections: { tasks: 'pending', presentations: 'pending' },
        ...options,
    });

/** Промежуточный после задач: презентации ещё считаются. */
export const partialAfterTasks = (options: ReportOptions = {}): DigestReport =>
    digestReport({
        sales: null,
        sections: { tasks: 'ready', presentations: 'pending' },
        ...options,
    });
