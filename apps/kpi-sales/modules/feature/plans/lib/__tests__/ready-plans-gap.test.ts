import { describe, expect, it } from 'vitest';
import type { RTableRow } from '@workspace/april-ui';
import { createIndicatorLabeler } from '@/modules/shared/lib/indicator-labels';
import {
    aggregateCells,
    buildUserAchievementCells,
    hasUnknownPlans,
    rowsWithAnyPlan,
    type PlanAchievementRow,
} from '../plan-achievement.util';
import {
    withPlanTableColumns,
    withPlanTotalColumns,
} from '../plan-columns-table.util';
import { achievementByUser, planColumnSpecs } from '../plan-columns.util';
import { PLAN_COLUMN_EMPTY_TEXT } from '../plan-columns.consts';
import type { PlanFactSources } from '../plan-fact.util';
import { READY_PLANS_RETRY_COOLDOWN_MS } from '../plans-by-day.consts';
import { READY_PLANS_GAP_TEXT } from '../plans-by-day.texts';
import {
    readyPlansToRequest,
    shouldRequestReadyPlan,
} from '../ready-plans-request.util';
import {
    aggregatePlanGap,
    ownEntry,
    ownReadyPlans,
    readyPlanGap,
} from '../ready-plans.util';
import { hasReadyUserPlans, userPlanTiles } from '../user-plan-tiles.util';
import { INDICATORS } from './plan-columns.fixtures';

/*
 * Готовые планы не пришли (ручка period упала или ещё идёт): ячейки,
 * итоги, колонки таблиц и плитки сотрудника говорят «планы не
 * загрузились» / «загружаем», а не молча «план не задан»; суммы с
 * неизвестными планами не считаются.
 */

const SOURCES: PlanFactSources = {
    report: [],
    callings: [],
    airtime: null,
    financeEmployees: [],
};
const FROM = '2026-12-01';
const TO = '2026-12-31';
const calls = INDICATORS.slice(0, 1);

const rowOf = (
    userId: number,
    plansByDay: Record<number, Record<string, number | null>>,
    status: Record<number, 'loading' | 'failed'>,
    indicators = calls,
): PlanAchievementRow => ({
    userId,
    userName: `Сотрудник ${userId}`,
    cells: buildUserAchievementCells(
        indicators,
        undefined,
        SOURCES,
        userId,
        FROM,
        TO,
        plansByDay,
        status,
    ),
});

describe('readyPlanGap', () => {
    it('план пришёл — причины нет, даже если статус остался', () => {
        expect(readyPlanGap({ 25: {} }, { 25: 'failed' }, 25)).toBeUndefined();
    });

    it('не пришёл — статус дозапроса; дозапрос ещё не начался — «загружаем»', () => {
        expect(readyPlanGap({}, { 25: 'failed' }, 25)).toBe('failed');
        expect(readyPlanGap({}, { 25: 'loading' }, 25)).toBe('loading');
        // Ни записи, ни статуса: план неизвестен, а не «не задан»
        expect(readyPlanGap({}, {}, 25)).toBe('loading');
        expect(readyPlanGap({}, undefined, 25)).toBe('loading');
    });

    it('планы по дням выключены — причины нет', () => {
        expect(readyPlanGap(undefined, { 25: 'failed' }, 25)).toBeUndefined();
    });

    it('агрегат: «грузится» важнее «не загрузились»', () => {
        expect(aggregatePlanGap([undefined, 'failed', 'loading'])).toBe(
            'loading',
        );
        expect(aggregatePlanGap([undefined, 'failed'])).toBe('failed');
        expect(aggregatePlanGap([undefined])).toBeUndefined();
    });

    it('своя запись: нет — пусто, а не пустая запись', () => {
        expect(ownEntry({ 25: { calls_done: 3 }, 31: {} }, 25)).toEqual({
            25: { calls_done: 3 },
        });
        expect(ownEntry({ 31: {} }, 25)).toEqual({});
    });

    it('планы рядового: чужие скрыты (без причины), свой — как пришёл', () => {
        const visible = ownReadyPlans({ 25: { calls_done: 3 } }, [25, 31], 25);
        expect(visible).toEqual({ 25: { calls_done: 3 }, 31: {} });
        expect(readyPlanGap(visible, {}, 31)).toBeUndefined();
        // Свой ещё не пришёл — неизвестен: «загружаем», а не «не задан»
        const ownUnknown = ownReadyPlans(
            { 31: { calls_done: 5 } },
            [25, 31],
            25,
        );
        expect(ownUnknown).toEqual({ 31: {} });
        expect(readyPlanGap(ownUnknown, {}, 25)).toBe('loading');
    });
});

describe('readyPlansToRequest — кого дозапрашивать', () => {
    const NOW = 1_000_000;

    it('пришедших и уже идущих не спрашиваем; повторы и id ≤ 0 отброшены', () => {
        expect(
            readyPlansToRequest(
                [1, 2, 2, 3, 0, -4],
                {
                    known: { 1: {} },
                    status: { 2: 'loading' },
                    triedAt: { 2: NOW },
                },
                NOW,
            ),
        ).toEqual([3]);
    });

    it('упавший — только когда окно повтора прошло (по отметке в сторе)', () => {
        const state = {
            known: {},
            status: { 5: 'failed' as const },
            triedAt: { 5: NOW },
        };
        const almost = NOW + READY_PLANS_RETRY_COOLDOWN_MS - 1;
        expect(shouldRequestReadyPlan(5, state, NOW)).toBe(false);
        expect(shouldRequestReadyPlan(5, state, almost)).toBe(false);
        expect(
            shouldRequestReadyPlan(5, state, NOW + READY_PLANS_RETRY_COOLDOWN_MS),
        ).toBe(true);
    });

    it('упавший без отметки попытки — можно спросить', () => {
        expect(
            shouldRequestReadyPlan(
                5,
                { known: {}, status: { 5: 'failed' }, triedAt: {} },
                NOW,
            ),
        ).toBe(true);
    });
});

describe('hasReadyUserPlans — гейт секции «Планы» сотрудника', () => {
    const CODES = ['calls_done', 'presentations_done'];

    it('план больше нуля хоть по одному показателю — секция есть', () => {
        const set = { 25: { calls_done: 0, presentations_done: 2 } };
        const notSet = { 25: { calls_done: 0, presentations_done: null } };
        expect(hasReadyUserPlans(set, {}, 25, CODES)).toBe(true);
        expect(hasReadyUserPlans(notSet, {}, 25, CODES)).toBe(false);
    });

    it('не загрузились — секция есть (плитки скажут почему); грузятся — нет', () => {
        expect(hasReadyUserPlans({}, { 25: 'failed' }, 25, CODES)).toBe(true);
        expect(hasReadyUserPlans({}, { 25: 'loading' }, 25, CODES)).toBe(false);
        expect(hasReadyUserPlans({}, { 25: 'failed' }, 25, [])).toBe(false);
    });
});

describe('ячейки достижения', () => {
    it('дозапрос упал — planGap failed, плана нет', () => {
        const [cell] = rowOf(25, {}, { 25: 'failed' }).cells;
        expect(cell).toMatchObject({ plan: null, planGap: 'failed' });
    });

    it('план пришёл (в том числе «не задан») — planGap нет', () => {
        const [set] = rowOf(25, { 25: { calls_done: 40 } }, {}).cells;
        const [notSet] = rowOf(25, { 25: { calls_done: null } }, {}).cells;
        expect(set?.planGap).toBeUndefined();
        expect(notSet).toEqual({
            code: 'calls_done',
            plan: null,
            fact: 0,
            percent: null,
        });
    });

    it('итог: чей-то план неизвестен — суммы плана нет, причина та же', () => {
        const rows = [
            rowOf(25, { 25: { calls_done: 40 } }, {}),
            rowOf(31, {}, { 31: 'failed' }),
        ];
        expect(aggregateCells(calls, rows)[0]).toMatchObject({
            plan: null,
            planGap: 'failed',
        });
        expect(
            aggregateCells(calls, [rows[0]!])[0]?.planGap,
        ).toBeUndefined();
    });

    it('строка с неизвестным планом не пропадает молча; Excel видит неизвестные', () => {
        const failed = rowOf(31, {}, { 31: 'failed' });
        const withoutPlan = rowOf(40, { 40: { calls_done: null } }, {});
        expect(
            rowsWithAnyPlan([failed, withoutPlan]).map(row => row.userId),
        ).toEqual([31]);
        expect(hasUnknownPlans([failed])).toBe(true);
        expect(hasUnknownPlans([withoutPlan])).toBe(false);
    });
});

describe('колонки планов в таблицах', () => {
    const SPECS = planColumnSpecs(calls, []);
    const labelOf = createIndicatorLabeler({});
    const tableRow = (id: number): RTableRow => ({
        id,
        name: `Сотрудник ${id}`,
        actions: [{ name: 'Звонок', value: 7, code: 'call_done' }],
    });

    it('план не загрузился — «—» с подсказкой, а не молчаливое «не задан»', () => {
        const byUser = achievementByUser([rowOf(31, {}, { 31: 'failed' })]);
        const [row] = withPlanTableColumns(
            [tableRow(31)],
            SPECS,
            byUser,
            labelOf,
        );
        const plan = row?.actions[0];
        expect(plan?.display).toBe(PLAN_COLUMN_EMPTY_TEXT);
        expect(plan?.tooltip).toBe(READY_PLANS_GAP_TEXT.failed.hint);
    });

    it('план не задан — «—» без подсказки, как раньше', () => {
        const byUser = achievementByUser([
            rowOf(40, { 40: { calls_done: null } }, {}),
        ]);
        const [row] = withPlanTableColumns(
            [tableRow(40)],
            SPECS,
            byUser,
            labelOf,
        );
        expect(row?.actions[0]?.display).toBe(PLAN_COLUMN_EMPTY_TEXT);
        expect(row?.actions[0]?.tooltip).toBeUndefined();
    });

    it('итог колонки: чей-то план неизвестен — суммы нет', () => {
        const byUser = achievementByUser([
            rowOf(25, { 25: { calls_done: 40 } }, {}),
            rowOf(31, {}, { 31: 'failed' }),
        ]);
        const [total] = withPlanTotalColumns(
            [{ name: 'Звонок', value: 7, code: 'call_done' }],
            [25, 31],
            SPECS,
            byUser,
            labelOf,
        );
        expect(total?.display).toBe(PLAN_COLUMN_EMPTY_TEXT);
        expect(total?.tooltip).toBe(READY_PLANS_GAP_TEXT.failed.hint);
        const [known] = withPlanTotalColumns(
            [{ name: 'Звонок', value: 7, code: 'call_done' }],
            [25],
            SPECS,
            byUser,
            labelOf,
        );
        expect(known?.value).toBe(40);
        expect(known?.tooltip).toBeUndefined();
    });
});

describe('плитки страницы сотрудника', () => {
    it('планы не загрузились — плитки есть (с подписью), а не пропавшая секция', () => {
        const row = rowOf(25, {}, { 25: 'failed' }, INDICATORS);
        expect(userPlanTiles(INDICATORS, row, true)).toHaveLength(
            INDICATORS.length,
        );
    });

    it('ещё грузятся — плиток нет, как раньше до прихода планов', () => {
        const row = rowOf(25, {}, { 25: 'loading' }, INDICATORS);
        expect(userPlanTiles(INDICATORS, row, true)).toEqual([]);
    });
});
