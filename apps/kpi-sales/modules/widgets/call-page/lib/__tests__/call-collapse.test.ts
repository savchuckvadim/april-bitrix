import { describe, expect, it } from 'vitest';
import { callBadgeRows } from '../call-badges';
import {
    CALL_BADGES_NOT_DONE_SHOWN,
    CALL_GOAL_CAUSES_SHOWN,
    collapseList,
} from '../call-collapse';
import { checkpoint } from './call-page-view.fixtures';

/*
 * Шум на коротких звонках: причины прокола — первые две, плашки «не
 * сделано» — первые четыре, остальное по «ещё N».
 */

describe('collapseList — причины прокола', () => {
    const causes = ['первая', 'вторая', 'третья', 'четвёртая', 'пятая'];

    it('первые две видны, остальные спрятаны', () => {
        expect(collapseList(causes, CALL_GOAL_CAUSES_SHOWN)).toEqual({
            shown: ['первая', 'вторая'],
            hidden: ['третья', 'четвёртая', 'пятая'],
        });
    });

    it('причин не больше предела — ничего не прячется', () => {
        expect(collapseList(causes.slice(0, 2), CALL_GOAL_CAUSES_SHOWN)).toEqual({
            shown: ['первая', 'вторая'],
            hidden: [],
        });
        expect(collapseList([], CALL_GOAL_CAUSES_SHOWN)).toEqual({ shown: [], hidden: [] });
    });
});

describe('collapseList — плашки «не сделано»', () => {
    const missed = (badge: string) =>
        checkpoint({ badge, status: 'missed', statusTitle: 'Пропущен' });
    const pills = callBadgeRows([
        checkpoint({ badge: 'Поздоровался' }),
        ...['А', 'Б', 'В', 'Г', 'Д', 'Е'].map(missed),
        checkpoint({ badge: 'Попрощался' }),
    ]).manager;

    it('«не сделано» помечены', () => {
        expect(pills.filter(pill => pill.notDone)).toHaveLength(6);
        expect(pills[0]?.notDone).toBe(false);
    });

    it('видно не больше четырёх «не сделано», выполненные не прячутся, порядок тот же', () => {
        const view = collapseList(pills, CALL_BADGES_NOT_DONE_SHOWN, pill => pill.notDone);
        expect(view.shown.map(pill => pill.text)).toEqual([
            'Поздоровался',
            'А — не сделано',
            'Б — не сделано',
            'В — не сделано',
            'Г — не сделано',
            'Попрощался',
        ]);
        expect(view.hidden.map(pill => pill.text)).toEqual(['Д — не сделано', 'Е — не сделано']);
    });
});
