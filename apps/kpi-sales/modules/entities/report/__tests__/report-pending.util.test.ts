import { describe, expect, it } from 'vitest';
import type { RTableProps } from '@workspace/april-ui';
import { defaultIndicatorLabeler } from '@/modules/shared/lib/indicator-labels';
import {
    appendPendingCells,
    pendingTotalColumns,
    REPORT_NOT_COUNTED_CELL,
    REPORT_PENDING_CELL,
    resolvePendingCell,
    splitPendingColumns,
} from '../lib/report-pending.util';
import type { Filter, ReportData } from '../model/types/report/report-type';

/*
 * Колонки, которые ещё считаются (предварительные цифры отчёта по частям):
 * в строках отчёта их нет — итоги, графики, рейтинги и CSV не покажут ноль;
 * таблицы событий дописывают их ячейками «…».
 */

const action = (innerCode: string, name: string) =>
    ({ innerCode, name }) as unknown as Filter;
const CALL_DONE = action('call_done', 'Звонок');
const OVERDUE = action('tasks_overdue', 'Просрочено (задачи)');

/** Строка как в промежуточном ответе: у колонки задач — 0-заглушка сервера. */
const row = (id: number, calls: number): ReportData =>
    ({
        id,
        user: { ID: id },
        userName: `Имя${id}`,
        kpi: [
            { id: 1, action: CALL_DONE, count: calls },
            { id: 2, action: OVERDUE, count: 0 },
        ],
    }) as unknown as ReportData;

describe('splitPendingColumns', () => {
    it('колонка задач ещё считается — уходит из всех строк, отдаётся отдельно', () => {
        const { report, pendingColumns } = splitPendingColumns(
            [row(1, 5), row(2, 7)],
            ['tasks_overdue'],
        );

        expect(pendingColumns).toEqual([OVERDUE]);
        expect(report.map(item => item.kpi.map(kpi => kpi.action.innerCode))).toEqual([
            ['call_done'],
            ['call_done'],
        ]);
        expect(report.map(item => item.kpi[0]?.count)).toEqual([5, 7]);
    });

    it('ничего не считается — те же строки, колонок нет', () => {
        const rows = [row(1, 5)];
        const split = splitPendingColumns(rows, []);
        expect(split.report).toBe(rows);
        expect(split.pendingColumns).toEqual([]);
    });

    it('колонки нет в строках (не выбрана в фильтре) — строки те же', () => {
        const rows = [row(1, 5)];
        const split = splitPendingColumns(rows, ['presentation_done']);
        expect(split.report).toBe(rows);
        expect(split.pendingColumns).toEqual([]);
    });
});

describe('ячейки «…» у колонок, которые ещё считаются', () => {
    const table: RTableProps = {
        code: 'report',
        firstCellName: 'Менеджер',
        data: [
            {
                id: 1,
                name: 'Имя1',
                actions: [{ name: 'Звонок', code: 'call_done', value: 5 }],
            },
        ],
    };

    it('в конце строки — «…» вместо числа, с кодом колонки', () => {
        const [first] = appendPendingCells(table, [OVERDUE]).data;
        expect(first?.actions).toEqual([
            { name: 'Звонок', code: 'call_done', value: 5 },
            {
                name: 'Просрочено (задачи)',
                code: 'tasks_overdue',
                value: 0,
                ...REPORT_PENDING_CELL,
            },
        ]);
        expect(first?.actions[1]?.display).toBe('…');
    });

    it('нечего дописывать — таблица та же', () => {
        expect(appendPendingCells(table, [])).toBe(table);
    });

    it('итог колонки — «…», название как у итога', () => {
        expect(pendingTotalColumns([OVERDUE], defaultIndicatorLabeler)).toEqual([
            {
                name: 'Просрочено (задачи)',
                code: 'tasks_overdue',
                value: 0,
                ...REPORT_PENDING_CELL,
            },
        ]);
    });
});

describe('итог не пришёл — колонку так и не досчитали', () => {
    const table: RTableProps = {
        code: 'report',
        firstCellName: 'Менеджер',
        data: [{ id: 1, name: 'Имя1', actions: [] }],
    };

    it('итог ждём — «…»; запрос упал — «—» с подсказкой про «Повторить»', () => {
        expect(resolvePendingCell(false)).toBe(REPORT_PENDING_CELL);
        const failed = resolvePendingCell(true);
        expect(failed).toBe(REPORT_NOT_COUNTED_CELL);
        expect(failed.display).toBe('—');
        expect(failed.tooltip).toContain('Повторить');
        expect(failed.tooltip).not.toContain('появится');
    });

    it('ячейки и итог берут переданный вид', () => {
        const [first] = appendPendingCells(
            table,
            [OVERDUE],
            REPORT_NOT_COUNTED_CELL,
        ).data;
        expect(first?.actions[0]).toMatchObject(REPORT_NOT_COUNTED_CELL);
        expect(
            pendingTotalColumns(
                [OVERDUE],
                defaultIndicatorLabeler,
                REPORT_NOT_COUNTED_CELL,
            )[0],
        ).toMatchObject(REPORT_NOT_COUNTED_CELL);
    });
});
