import { describe, expect, it } from 'vitest';
import { CALLS_LIST_SORT_TEXT } from '@/modules/entities/calls-list';
import { CALLS_LIST_SORT_OPTIONS, callsListSortOptions } from '../calls-list-filter-options';

/*
 * Порядок строк: при скрытых видом разбора оценках порядка по оценке нет —
 * сервер его всё равно не применяет. Без вида — все четыре варианта.
 */

describe('callsListSortOptions — варианты порядка', () => {
    it('оценки видны — все четыре, как раньше', () => {
        expect(callsListSortOptions(false)).toBe(CALLS_LIST_SORT_OPTIONS);
        expect(CALLS_LIST_SORT_OPTIONS.map(option => option.value)).toEqual([
            'date_desc',
            'date_asc',
            'score_asc',
            'score_desc',
        ]);
    });

    it('оценки скрыты — только по дате', () => {
        expect(callsListSortOptions(true)).toEqual([
            { value: 'date_desc', label: CALLS_LIST_SORT_TEXT.date_desc },
            { value: 'date_asc', label: CALLS_LIST_SORT_TEXT.date_asc },
        ]);
    });

    it('в подписях без оценок нет слова «оценка»', () => {
        expect(callsListSortOptions(true).some(option => option.label.includes('оценк'))).toBe(
            false,
        );
    });
});
