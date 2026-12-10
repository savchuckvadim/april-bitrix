import { describe, expect, it } from 'vitest';
import type { StructureSection } from '@/modules/entities/department';
import { isLowerBetterKpiCode, TASKS_OVERDUE_KPI_CODE } from '@/modules/shared';
import {
    buildSectionRating,
    buildUserRating,
    type RatingDataset,
} from '../rating.util';

/**
 * «Просрочено (задачи)» в рейтингах — «меньше — лучше»: места по
 * возрастанию; остальные показатели — по убыванию.
 */
const dataset: RatingDataset = {
    actions: [
        { code: 'call_done', name: 'Звонок' },
        { code: TASKS_OVERDUE_KPI_CODE, name: 'Просрочено (задачи)' },
    ],
    rows: [
        { userId: 1, name: 'Иван', values: { call_done: 3, tasks_overdue: 5 } },
        { userId: 2, name: 'Пётр', values: { call_done: 7, tasks_overdue: 0 } },
        { userId: 3, name: 'Анна', values: { call_done: 1, tasks_overdue: 2 } },
    ],
};

describe('рейтинги: «меньше — лучше»', () => {
    it('код просрочек по задачам — «меньше — лучше», остальные — нет', () => {
        expect(isLowerBetterKpiCode(TASKS_OVERDUE_KPI_CODE)).toBe(true);
        expect(isLowerBetterKpiCode('call_done')).toBe(false);
    });

    it('сотрудники: обычный показатель по убыванию, просрочки — по возрастанию', () => {
        expect(buildUserRating(dataset, 'call_done').map(row => row.name)).toEqual(
            ['Пётр', 'Иван', 'Анна'],
        );
        expect(
            buildUserRating(dataset, TASKS_OVERDUE_KPI_CODE).map(row => row.name),
        ).toEqual(['Пётр', 'Анна', 'Иван']);
    });

    it('группы: сумма просрочек по возрастанию', () => {
        const sections: StructureSection[] = [
            { id: 'a', name: 'Группа А', userIds: [1] },
            { id: 'b', name: 'Группа Б', userIds: [2, 3] },
        ];
        expect(
            buildSectionRating(dataset, sections, TASKS_OVERDUE_KPI_CODE),
        ).toEqual([
            { name: 'Группа Б', value: 2 },
            { name: 'Группа А', value: 5 },
        ]);
    });
});
