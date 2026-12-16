import { describe, expect, it } from 'vitest';
import type { PlanTargetsByCode } from '../../model';
import type { ReadyPlansByUser } from '../../model/plans-by-day.types';
import {
    buildUserAchievementCells,
    type PlanAchievementRow,
} from '../plan-achievement.util';
import type { PlanFactSources } from '../plan-fact.util';
import { planForRange } from '../plan-period.util';
import { isUserPlanSet, userPlanTiles } from '../user-plan-tiles.util';
import { achievementRow, INDICATORS } from './plan-columns.fixtures';

/*
 * Плитки «Планов» на странице сотрудника. При планах по дням план ≤ 0 —
 * «плана нет», плитки нет: готовый план периода бывает ровно 0 (период
 * полного отсутствия: звонковая норма падает до 0, продажи остаются),
 * звонки под такой план не заявляются, и плитка висела бы «—» со
 * скелетоном. Без планов по дням — как на проде: плитка при заданном
 * плане (cell.plan !== null), даже если цель за период округлилась до 0.
 */

const USER_ID = 25;
const FROM = '2026-12-01';
const TO = '2026-12-31';

/** Звонки ещё не пришли — как на странице, где их не заявили. */
const SOURCES: PlanFactSources = {
    report: [],
    callings: [],
    airtime: null,
    financeEmployees: [],
    gaps: { calling: 'pending' },
};

const rowOf = (
    targets: PlanTargetsByCode | undefined,
    plansByDay?: ReadyPlansByUser,
): PlanAchievementRow => ({
    userId: USER_ID,
    userName: `Сотрудник ${USER_ID}`,
    cells: buildUserAchievementCells(
        INDICATORS,
        targets,
        SOURCES,
        USER_ID,
        FROM,
        TO,
        plansByDay,
    ),
});

const tileCodes = (
    row: PlanAchievementRow | undefined,
    byDay: boolean,
): string[] =>
    userPlanTiles(INDICATORS, row, byDay).map(tile => tile.indicator.code);

describe('isUserPlanSet', () => {
    it('план больше нуля — план есть', () => {
        expect(isUserPlanSet(40)).toBe(true);
        expect(isUserPlanSet(0.01)).toBe(true);
    });

    it('ноль, меньше нуля или не задан — плана нет', () => {
        expect(isUserPlanSet(0)).toBe(false);
        expect(isUserPlanSet(-5)).toBe(false);
        expect(isUserPlanSet(null)).toBe(false);
        expect(isUserPlanSet(undefined)).toBe(false);
    });
});

describe('userPlanTiles: планы по дням', () => {
    it('план периода 0 (полное отсутствие) — плитки нет, продажи на месте', () => {
        const row = rowOf(undefined, {
            [USER_ID]: {
                calls_done: 0,
                calls_over_30s: 0,
                sales_monthly_amount: 150000,
            },
        });
        expect(tileCodes(row, true)).toEqual(['sales_monthly_amount']);
    });

    it('общая ячейка достижения не меняется: план 0 в ней остаётся 0', () => {
        const row = rowOf(undefined, { [USER_ID]: { calls_over_30s: 0 } });
        const over30 = row.cells.find(cell => cell.code === 'calls_over_30s');
        // Колонки планов в таблицах отчёта читают эту ячейку как раньше.
        expect(over30?.plan).toBe(0);
        expect(tileCodes(row, true)).toEqual([]);
    });

    it('план больше нуля — плитка есть, план — готовое число периода', () => {
        const row = rowOf(undefined, {
            [USER_ID]: { calls_done: 0, calls_over_30s: 20.456 },
        });
        const tiles = userPlanTiles(INDICATORS, row, true);
        expect(tiles.map(tile => tile.indicator.code)).toEqual([
            'calls_over_30s',
        ]);
        expect(tiles[0]?.cell.plan).toBe(20.46);
    });

    it('все планы периода нулевые — плиток нет, секцию не рисуем', () => {
        const row = rowOf(undefined, {
            [USER_ID]: { calls_done: 0, calls_over_30s: 0 },
        });
        expect(tileCodes(row, true)).toEqual([]);
    });

    it('готовые планы периода ещё не пришли — плиток нет', () => {
        expect(tileCodes(rowOf(undefined, {}), true)).toEqual([]);
    });

    it('цели из полей при планах по дням не читаются', () => {
        const row = rowOf(
            { calls_over_30s: 20 },
            { [USER_ID]: { calls_over_30s: 0 } },
        );
        expect(tileCodes(row, true)).toEqual([]);
    });
});

describe('userPlanTiles: без планов по дням — как на проде', () => {
    it('цель больше нуля — плитка с целью, пересчитанной на период', () => {
        const row = rowOf({
            calls_done: 3100,
            calls_over_30s: 0,
            presentations_done: null,
        });
        const tiles = userPlanTiles(INDICATORS, row, false);
        expect(tiles.map(tile => tile.indicator.code)).toEqual(['calls_done']);
        expect(tiles[0]?.cell.plan).toBe(planForRange(3100, 'month', FROM, TO));
    });

    it('цель больше нуля округлилась за период до 0 — плитка есть', () => {
        // Годовая цель 0,05 за декабрь: 0,05 / 12 ≈ 0,004 → 0 до сотых.
        expect(planForRange(0.05, 'year', FROM, TO)).toBe(0);
        const row = rowOf({ offers_sent: 0.05 });
        const tiles = userPlanTiles(INDICATORS, row, false);
        expect(tiles.map(tile => tile.indicator.code)).toEqual(['offers_sent']);
        expect(tiles[0]?.cell.plan).toBe(0);
    });

    it('цель отсутствует — плитки нет', () => {
        const row = rowOf({ calls_done: 3100, presentations_done: null });
        // Кодов offers_sent и прочих в целях нет, presentations_done — null.
        expect(tileCodes(row, false)).toEqual(['calls_done']);
    });

    it('плитки — ровно ячейки с заданным планом, как по прежнему правилу', () => {
        const row = rowOf({
            calls_done: 3100,
            presentations_done: 12,
            calls_over_30s: 0,
            offers_sent: -1,
        });
        const withPlan = row.cells
            .filter(cell => cell.plan !== null)
            .map(cell => cell.code);
        expect(tileCodes(row, false)).toEqual(withPlan);
        expect(withPlan).toEqual(['calls_done', 'presentations_done']);
    });

    it('целей нет — плиток нет', () => {
        expect(tileCodes(rowOf(undefined), false)).toEqual([]);
    });

    it('строки достижения нет — плиток нет', () => {
        expect(tileCodes(undefined, false)).toEqual([]);
    });
});

describe('userPlanTiles: одна и та же ячейка с планом 0', () => {
    const row = achievementRow(USER_ID, { calls_done: 0 });

    it('при планах по дням — плитки нет', () => {
        expect(tileCodes(row, true)).toEqual([]);
    });

    it('без планов по дням — плитка есть, как на проде', () => {
        expect(tileCodes(row, false)).toEqual(['calls_done']);
    });
});
