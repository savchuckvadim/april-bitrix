import { describe, expect, it } from 'vitest';
import {
    DIGEST_TASKS_SCOPE_LINE,
    buildDigestRows,
    type DigestEmployee,
    type DigestTasksCounters,
} from '@/modules/entities/digest';
import { DIGEST_DRILL_HINT_LINE, isDrillableValue } from '../../../lib/digest-drill.util';
import { DIGEST_TASKS_PENDING_HINT } from '../../../lib/digest-tab-sections';
import {
    cellLinesOf,
    isPendingCell,
    tableColumnOptions,
    toggleHiddenColumn,
    visibleTableColumns,
    type DigestCellContext,
} from '../digest-table.util';

const tasks: DigestTasksCounters = {
    morning: { total: 3, night: 1 },
    ever: { total: 5, morning: 3, addedCreated: 2, addedMovedIn: 0, beforeStart: 0, movedAway: 1 },
    now: { total: 4, closedInDay: 2, closedLater: 0, open: 2 },
    closed: { total: 6, inDay: 2, overdue: 4, future: 0, noDeadline: 0 },
};

const count = (byType: Record<string, number> = {}) => ({
    total: Object.values(byType).reduce((sum, value) => sum + value, 0),
    byType,
});

const employee = (overrides: Partial<DigestEmployee> = {}): DigestEmployee => ({
    userId: 7,
    name: 'Сотр',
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
    ...overrides,
});

const context: DigestCellContext = {
    names: { types: { xo: 'Холодный звонок' }, reasons: { busy: 'Занято' } },
    tasks: { meta: null, date: '2026-12-11', isPastDay: false },
    tasksPending: false,
};

describe('visibleTableColumns — колонки таблицы', () => {
    it('задачи не считают — колонок задач нет', () => {
        const columns = visibleTableColumns(false, []);
        expect(columns).not.toContain('tasksEver');
        expect(columns[0]).toBe('plannedAtStart');
    });

    it('задачи считают — блок сразу после «План CRM»', () => {
        expect(visibleTableColumns(true, []).slice(0, 5)).toEqual([
            'plannedAtStart',
            'tasksMorning',
            'tasksEver',
            'tasksNow',
            'tasksClosed',
        ]);
    });

    it('скрытые пользователем колонки убраны, порядок прежний', () => {
        const columns = visibleTableColumns(true, ['tasksEver', 'done']);
        expect(columns).not.toContain('tasksEver');
        expect(columns).not.toContain('done');
        expect(columns.indexOf('tasksMorning')).toBeLessThan(columns.indexOf('tasksNow'));
    });
});

describe('tableColumnOptions / toggleHiddenColumn — настройка колонок', () => {
    it('пункты — все доступные колонки с отметкой видимости', () => {
        const options = tableColumnOptions(true, ['sales']);
        expect(options.find(option => option.code === 'sales')?.visible).toBe(false);
        expect(options.find(option => option.code === 'tasksNow')).toMatchObject({
            label: 'Сейчас на день',
            visible: true,
        });
        expect(tableColumnOptions(false, []).some(option => option.code === 'tasksNow')).toBe(false);
    });

    it('полное название — только если отличается от подписи колонки', () => {
        const options = tableColumnOptions(false, []);
        expect(options.find(option => option.code === 'sales')?.hint).toBeNull();
        expect(options.find(option => option.code === 'plannedAtStart')?.hint).toBe(
            'Запланировано в CRM на день',
        );
    });

    it('клик скрывает видимую и показывает скрытую', () => {
        expect(toggleHiddenColumn([], 'done')).toEqual(['done']);
        expect(toggleHiddenColumn(['done', 'sales'], 'done')).toEqual(['sales']);
    });
});

describe('cellLinesOf — подсказка ячейки', () => {
    it('разбивка по типам и «нажмите» у кликабельного числа', () => {
        const [row] = buildDigestRows([employee({ done: count({ xo: 2 }) })]);
        expect(cellLinesOf(row!, 'done', context)).toEqual([
            'Холодный звонок: 2',
            DIGEST_DRILL_HINT_LINE,
        ]);
    });

    it('«Не сост.» — с причинами', () => {
        const [row] = buildDigestRows([
            employee({ notHeld: count({ xo: 1 }), noresultReasons: { busy: 1 } }),
        ]);
        expect(cellLinesOf(row!, 'notHeld', context)).toContain('причина — Занято: 1');
    });

    it('задачи — определение и общая строка, клик открывает список', () => {
        const [row] = buildDigestRows([employee({ tasks })]);
        const lines = cellLinesOf(row!, 'tasksClosed', context);
        expect(lines[0]).toContain('старые просроченные 4');
        expect(lines).toContain(DIGEST_TASKS_SCOPE_LINE);
        expect(lines[lines.length - 1]).toBe(DIGEST_DRILL_HINT_LINE);
    });

    it('проценты, звонки и нули не кликабельны', () => {
        expect(isDrillableValue('resultRate', 0.5)).toBe(false);
        expect(isDrillableValue('callsCount', 12)).toBe(false);
        expect(isDrillableValue('done', 0)).toBe(false);
        expect(isDrillableValue('tasksMorning', null)).toBe(false);
        expect(isDrillableValue('tasksMorning', 3)).toBe(true);
    });
});

describe('isPendingCell — колонки задач, пока задачи ещё считаются', () => {
    const pendingContext: DigestCellContext = { ...context, tasksPending: true };

    it('колонки задач — «…» с подсказкой, остальные колонки — как обычно', () => {
        const [row] = buildDigestRows([employee({ tasks: null, done: count({ xo: 2 }) })]);
        expect(isPendingCell('tasksEver', pendingContext)).toBe(true);
        expect(isPendingCell('done', pendingContext)).toBe(false);
        expect(cellLinesOf(row!, 'tasksEver', pendingContext)).toEqual([
            DIGEST_TASKS_PENDING_HINT,
        ]);
        expect(cellLinesOf(row!, 'done', pendingContext)).toContain('Холодный звонок: 2');
    });

    it('задачи готовы — ячейка не ждёт', () => {
        expect(isPendingCell('tasksEver', context)).toBe(false);
    });
});
