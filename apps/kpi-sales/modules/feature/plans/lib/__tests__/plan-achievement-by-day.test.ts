import { describe, expect, it } from 'vitest';
import { buildUserAchievementCells } from '../plan-achievement.util';
import type { PlanFactSources } from '../plan-fact.util';
import { planForRange } from '../plan-period.util';
import { INDICATORS } from './plan-columns.fixtures';

/*
 * Достижение планов при планах по дням: план — готовое число бэка (колонки
 * планов, «план · %», Excel, страница сотрудника берут его отсюда), цель
 * из полей пользователя и её пересчёт не участвуют. Выключены — как было.
 */

const SOURCES: PlanFactSources = {
    report: [],
    callings: [],
    airtime: null,
    financeEmployees: [],
};

const calls = INDICATORS.slice(0, 1);
const FROM = '2026-12-01';
const TO = '2026-12-10';

describe('buildUserAchievementCells', () => {
    it('планы по дням: готовый план периода, цель из полей не используется', () => {
        const [cell] = buildUserAchievementCells(
            calls,
            { calls_done: 3100 },
            SOURCES,
            25,
            FROM,
            TO,
            { 25: { calls_done: 76.190476 } },
        );
        expect(cell).toEqual({
            code: 'calls_done',
            plan: 76.19,
            fact: 0,
            percent: 0,
        });
    });

    it('планы по дням ещё не пришли — плана нет', () => {
        const [cell] = buildUserAchievementCells(
            calls,
            { calls_done: 3100 },
            SOURCES,
            25,
            FROM,
            TO,
            {},
        );
        expect(cell?.plan).toBeNull();
        expect(cell?.percent).toBeNull();
        // Неизвестен, а не «не задан»: ячейка пишет «загружаем»
        expect(cell?.planGap).toBe('loading');
    });

    it('выключены — прежний пересчёт цели на период', () => {
        const [cell] = buildUserAchievementCells(
            calls,
            { calls_done: 3100 },
            SOURCES,
            25,
            FROM,
            TO,
        );
        expect(cell?.plan).toBe(planForRange(3100, 'month', FROM, TO));
    });
});
