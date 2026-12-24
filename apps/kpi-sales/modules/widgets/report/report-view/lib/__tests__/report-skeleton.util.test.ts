import { describe, expect, it } from 'vitest';
import { defaultIndicatorLabeler } from '@/modules/shared/lib/indicator-labels';
import {
    REPORT_SKELETON_CELL,
    REPORT_SKELETON_PLACEHOLDER_COLUMN,
} from '../report-blocks.consts';
import {
    buildReportSkeletonRows,
    skeletonColumnsOf,
    skeletonUserName,
} from '../report-skeleton.util';

/*
 * Каркас таблицы событий, пока цифр нет: имена сотрудников из структуры и
 * прочерки — не нули (ещё не посчитанное число нулём не показывается).
 */

const USERS = [
    { ID: 11, NAME: 'Анна', LAST_NAME: 'Петрова' },
    { ID: '12', NAME: 'Иван', LAST_NAME: '' },
];

describe('buildReportSkeletonRows', () => {
    it('строка на каждого сотрудника: id и имя из структуры, как в отчёте', () => {
        const rows = buildReportSkeletonRows(USERS, []);
        expect(rows.map(row => [row.id, row.name])).toEqual([
            [11, 'Анна Петрова'],
            [12, 'Иван'],
        ]);
    });

    it('в ячейках — прочерки, а не нули', () => {
        const rows = buildReportSkeletonRows(USERS, [
            { code: 'call_done', name: 'Звонок' },
            { code: 'presentation_done', name: 'Презентация' },
        ]);
        const cells = rows.flatMap(row => row.actions);
        expect(cells).toHaveLength(4);
        expect(cells.every(cell => cell.display === REPORT_SKELETON_CELL)).toBe(true);
        expect(cells.map(cell => cell.display)).not.toContain('0');
        expect(rows[0]?.actions.map(cell => cell.name)).toEqual([
            'Звонок',
            'Презентация',
        ]);
    });

    it('показатели ещё не известны (первое открытие) — одна общая колонка с прочерком', () => {
        const [first] = buildReportSkeletonRows(USERS, []);
        expect(first?.actions).toEqual([
            {
                name: REPORT_SKELETON_PLACEHOLDER_COLUMN,
                value: 0,
                display: REPORT_SKELETON_CELL,
            },
        ]);
    });

    it('сотрудников нет — строк нет', () => {
        expect(buildReportSkeletonRows([], [{ name: 'Звонок' }])).toEqual([]);
    });
});

describe('skeletonUserName', () => {
    it('нет ни имени, ни фамилии — «Менеджер», как в таблице', () => {
        expect(skeletonUserName({ ID: 1 })).toBe('Менеджер');
        expect(skeletonUserName({ ID: 1, NAME: '  ', LAST_NAME: ' Сидоров ' })).toBe(
            'Сидоров',
        );
    });
});

describe('skeletonColumnsOf', () => {
    it('колонки — выбранные показатели прошлого ответа, со своими названиями', () => {
        expect(
            skeletonColumnsOf(
                [
                    { innerCode: 'call_done', name: 'Звонок' },
                    { innerCode: 'tasks_overdue' },
                ],
                defaultIndicatorLabeler,
            ),
        ).toEqual([
            { code: 'call_done', name: 'Звонок' },
            { code: 'tasks_overdue', name: 'Unknown' },
        ]);
    });
});
