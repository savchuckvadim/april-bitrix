import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CALLS_LIST_TEXT, defaultCallsListQuery } from '@/modules/entities/calls-list';
import { CallsListFilters } from '../CallsListFilters';

/*
 * Строка фильтров при скрытых видом разбора оценках — без отбора «Оценка AI
 * от — до». Без вида — как раньше.
 */

const T = CALLS_LIST_TEXT.filters;

const filters = (hideScores: boolean): string =>
    renderToStaticMarkup(
        createElement(CallsListFilters, {
            query: defaultCallsListQuery(new Date('2026-12-02T09:00:00.000Z')),
            facets: null,
            callTypesLock: null,
            periodProblem: null,
            filtered: false,
            hideScores,
            onChange: () => undefined,
            onReset: () => undefined,
        }),
    );

describe('CallsListFilters — отбор по оценке', () => {
    it('оценки видны — «Оценка AI от — до» есть', () => {
        const markup = filters(false);
        expect(markup).toContain(T.scoreFrom);
        expect(markup).toContain(T.scoreTo);
    });

    it('оценки скрыты — отбора по оценке нет, остальные фильтры на месте', () => {
        const markup = filters(true);
        expect(markup).not.toContain(T.scoreFrom);
        expect(markup).not.toContain(T.scoreTo);
        expect(markup).not.toContain(T.score);
        expect(markup).toContain(T.reviews);
        expect(markup).toContain(T.sort);
    });
});
