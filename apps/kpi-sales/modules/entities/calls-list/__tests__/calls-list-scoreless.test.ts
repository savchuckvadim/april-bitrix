import { describe, expect, it } from 'vitest';
import {
    CALLS_LIST_SCORE_SORTS,
    CALLS_LIST_SORTS,
    callsListDisagreeTitle,
    callsListHidesScores,
    callsListScorelessPatch,
    defaultCallsListQuery,
    isCallsListScoreSort,
    patchCallsListQuery,
    type CallsListQuery,
} from '..';

/*
 * Оценки скрыты видом разбора портала: сервер не отдаёт оценки и не
 * применяет отбор и порядок по оценке. Список прячет колонку, фильтр и
 * порядок по оценке, а оставшиеся в адресе — снимает. Старый сервер поля
 * `view` не присылает — всё как раньше.
 */

const TODAY = new Date('2026-12-02T09:00:00.000Z');
const query = (patch: Partial<CallsListQuery> = {}): CallsListQuery => ({
    ...defaultCallsListQuery(TODAY),
    ...patch,
});

describe('callsListHidesScores — скрыты ли оценки', () => {
    it('ответа ещё нет — не скрыты', () => {
        expect(callsListHidesScores(null)).toBe(false);
        expect(callsListHidesScores(undefined)).toBe(false);
    });

    it('старый сервер без view — не скрыты', () => {
        expect(callsListHidesScores({})).toBe(false);
    });

    it('битый view — не скрыты', () => {
        expect(callsListHidesScores({ view: 'yes' })).toBe(false);
        expect(callsListHidesScores({ view: { hideScores: 'true' } })).toBe(false);
    });

    it('view с hideScores — скрыты', () => {
        expect(callsListHidesScores({ view: { hideScores: true } })).toBe(true);
        expect(callsListHidesScores({ view: { hideScores: false } })).toBe(false);
    });
});

describe('callsListDisagreeTitle — подсказка к пометке несогласия', () => {
    it('оценки видны — прежняя, об оценке AI', () => {
        expect(callsListDisagreeTitle(false)).toBe('Руководители, не согласные с оценкой AI');
    });

    it('оценки скрыты — о разборе AI, без слова «оценка»', () => {
        expect(callsListDisagreeTitle(true)).toBe('Руководители, не согласные с разбором AI');
        expect(callsListDisagreeTitle(true)).not.toContain('оцен');
    });
});

describe('isCallsListScoreSort — порядок по оценке', () => {
    it('по оценке — два порядка из четырёх', () => {
        expect(CALLS_LIST_SORTS.filter(isCallsListScoreSort)).toEqual([...CALLS_LIST_SCORE_SORTS]);
        expect(isCallsListScoreSort('date_desc')).toBe(false);
        expect(isCallsListScoreSort('date_asc')).toBe(false);
    });
});

describe('callsListScorelessPatch — фильтры по оценке из старого адреса', () => {
    it('ничего по оценке нет — править нечего', () => {
        expect(callsListScorelessPatch(query())).toBeNull();
        expect(callsListScorelessPatch(query({ sort: 'date_asc', page: 3 }))).toBeNull();
    });

    it('границы оценки — снимаются, порядок и страница остаются', () => {
        expect(
            callsListScorelessPatch(query({ scoreMin: 3, scoreMax: 7, sort: 'date_asc', page: 2 })),
        ).toEqual({ scoreMin: null, scoreMax: null, sort: 'date_asc', page: 2 });
    });

    it.each(['score_asc', 'score_desc'] as const)(
        'порядок «%s» — становится «сначала новые», страница остаётся',
        sort => {
            expect(callsListScorelessPatch(query({ sort, page: 4 }))).toEqual({
                scoreMin: null,
                scoreMax: null,
                sort: 'date_desc',
                page: 4,
            });
        },
    );

    it('после правки фильтры чистые и повторная правка не нужна', () => {
        const before = query({ scoreMin: 5, sort: 'score_desc', page: 2 });
        const patch = callsListScorelessPatch(before);
        expect(patch).not.toBeNull();
        const after = patchCallsListQuery(before, patch ?? {});
        expect(after).toMatchObject({ scoreMin: null, scoreMax: null, sort: 'date_desc', page: 2 });
        expect(callsListScorelessPatch(after)).toBeNull();
    });
});
