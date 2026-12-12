import { describe, expect, it } from 'vitest';
import type { DigestEmployee, DigestReport, DigestTasksCounters } from '../model';
import { buildDigestRows, metricValuesOf, sumRows } from '../lib/digest-metrics.util';
import { isDigestTasksShown, taskMetricValues } from '../lib/digest-tasks.util';
import {
    DIGEST_RATING_CHART_METRICS,
    DIGEST_TABLE_METRICS,
    isDigestTaskMetric,
} from '../lib/digest-catalog';

const tasksCounters = (overrides: Partial<DigestTasksCounters> = {}): DigestTasksCounters => ({
    morning: { total: 20, night: 2 },
    ever: { total: 127, morning: 20, addedCreated: 101, addedMovedIn: 5, beforeStart: 1, movedAway: 11 },
    now: { total: 116, closedInDay: 90, closedLater: 4, open: 22 },
    closed: { total: 962, inDay: 249, overdue: 554, future: 150, noDeadline: 9 },
    ...overrides,
});

const count = () => ({ total: 0, byType: {} });

const employee = (userId: number, tasks?: DigestTasksCounters | null): DigestEmployee => ({
    userId,
    name: `Сотр ${userId}`,
    plannedAtStart: count(),
    planned: count(),
    plannedBeyond: count(),
    done: count(),
    notHeld: count(),
    postponed: count(),
    expired: count(),
    documents: count(),
    sales: 0,
    refusals: 0,
    noresultReasons: {},
    calls: null,
    records: [],
    plannedAtStartRecords: [],
    ...(tasks === undefined ? {} : { tasks }),
});

const report = (employees: DigestEmployee[], enabled: boolean | null): DigestReport => ({
    period: { kind: 'day', from: '2026-12-11', to: '2026-12-11' },
    generatedAt: '2026-12-11T12:00:00.000Z',
    catalog: { types: [], actions: [], noresultReasons: [] },
    listId: '1',
    employees,
    summary: { usersCount: 0, totals: employees[0]!, calls: null, callsUsersCount: 0 },
    warnings: [],
    truncated: false,
    presentations: null,
    ...(enabled === null
        ? {}
        : { tasksMeta: { enabled, dayStart: null, computedAt: null, truncated: false } }),
});

describe('taskMetricValues — числа колонок задач', () => {
    it('берёт total каждой колонки', () => {
        expect(taskMetricValues(tasksCounters())).toEqual({
            tasksMorning: 20,
            tasksEver: 127,
            tasksNow: 116,
            tasksClosed: 962,
        });
    });

    it('задачи не посчитаны (null / нет поля) — все «—»', () => {
        const empty = { tasksMorning: null, tasksEver: null, tasksNow: null, tasksClosed: null };
        expect(taskMetricValues(null)).toEqual(empty);
        expect(taskMetricValues(undefined)).toEqual(empty);
    });

    it('рабочий день не начался — «С утра» «—», остальное есть', () => {
        const values = taskMetricValues(tasksCounters({ morning: null }));
        expect(values.tasksMorning).toBeNull();
        expect(values.tasksEver).toBe(127);
    });
});

describe('isDigestTasksShown — колонки задач в таблице', () => {
    it('включено и поле tasks пришло (даже null) — показываем', () => {
        expect(isDigestTasksShown(report([employee(1, tasksCounters())], true))).toBe(true);
        expect(isDigestTasksShown(report([employee(1, null)], true))).toBe(true);
    });

    it('выключено, нет tasksMeta или поля tasks (старый бэк) — не показываем', () => {
        expect(isDigestTasksShown(report([employee(1, tasksCounters())], false))).toBe(false);
        expect(isDigestTasksShown(report([employee(1, tasksCounters())], null))).toBe(false);
        expect(isDigestTasksShown(report([employee(1)], true))).toBe(false);
    });
});

describe('metricValuesOf / sumRows с задачами', () => {
    it('строка сотрудника несёт числа задач', () => {
        const [row] = buildDigestRows([employee(1, tasksCounters())]);
        expect(row!.values.tasksEver).toBe(127);
        expect(metricValuesOf(employee(2), null).tasksEver).toBeNull();
    });

    it('итог — сумма по тем, у кого посчитано; ни у кого — «—»', () => {
        const rows = buildDigestRows([
            employee(1, tasksCounters()),
            employee(2, null),
            employee(3, tasksCounters({ morning: null })),
        ]);
        const total = sumRows(rows);
        expect(total.tasksEver).toBe(254);
        expect(total.tasksMorning).toBe(20);
        expect(sumRows(buildDigestRows([employee(4, null)])).tasksNow).toBeNull();
        // обычные счётчики по-прежнему 0, а не «—»
        expect(sumRows(buildDigestRows([employee(4, null)])).done).toBe(0);
    });
});

describe('каталог: блок задач после «План CRM», рейтинги без задач', () => {
    it('задачи стоят сразу после «План CRM»', () => {
        expect(DIGEST_TABLE_METRICS.slice(0, 5)).toEqual([
            'plannedAtStart',
            'tasksMorning',
            'tasksEver',
            'tasksNow',
            'tasksClosed',
        ]);
    });

    it('в графике рейтинга задач нет', () => {
        expect(DIGEST_RATING_CHART_METRICS.some(code => isDigestTaskMetric(code))).toBe(false);
        expect(DIGEST_RATING_CHART_METRICS).toContain('plannedAtStart');
    });
});
