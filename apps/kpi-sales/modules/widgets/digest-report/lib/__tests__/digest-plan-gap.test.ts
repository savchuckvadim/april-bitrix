import { describe, expect, it } from 'vitest';
import type { DigestEmployee } from '@/modules/entities/digest';
import type { EnabledPlanIndicator } from '@/modules/feature/plans';
import {
    aggregateDigestPlanCells,
    buildDigestPlanRatingBoards,
    buildDigestPlanRows,
} from '../digest-plan-fact.util';

/*
 * «План дня» при планах по дням: готовый план дня не пришёл (дозапрос
 * упал или идёт) — у ячейки planGap («планы не загрузились»), а не «план
 * не задан»; итог без суммы плана. Недоступный в дне показатель (финансы)
 * плана не имеет вовсе — причины у него нет.
 */

const count = (byType: Record<string, number> = {}) => ({
    total: Object.values(byType).reduce((sum, value) => sum + value, 0),
    byType,
});

const employee = (userId: number): DigestEmployee => ({
    userId,
    name: `Сотр ${userId}`,
    plannedAtStart: count({ call: 40 }),
    planned: count(),
    plannedBeyond: count(),
    done: count({ call: 20 }),
    notHeld: count(),
    postponed: count(),
    expired: count(),
    documents: count(),
    sales: 0,
    refusals: 0,
    noresultReasons: {},
    calls: null,
    records: [],
    plannedAtStartRecords: [],
});

const indicator = (
    code: string,
    factKey: string,
    factSource: EnabledPlanIndicator['factSource'] = 'kpi',
): EnabledPlanIndicator =>
    ({
        code,
        unit: 'count',
        factSource,
        factKey,
        defaultName: code,
        displayName: code,
        periodType: 'month',
    }) as EnabledPlanIndicator;

const CALLS = indicator('calls_done', 'call_done');
const MONEY = indicator('sales_monthly_amount', 'monthlyAmount', 'finance');
const DATE = '2026-12-16';

describe('buildDigestPlanRows — план дня не пришёл', () => {
    it('дозапрос упал — planGap failed, плана нет', () => {
        const [row] = buildDigestPlanRows(
            [employee(7)],
            [CALLS, MONEY],
            {},
            DATE,
            {},
            { 7: 'failed' },
        );
        expect(row?.cells[0]).toMatchObject({ plan: null, planGap: 'failed' });
        // Финансы в дне недоступны: плана нет и не ждём
        expect(row?.cells[1]?.planGap).toBeUndefined();
    });

    it('план пришёл — причины нет', () => {
        const [row] = buildDigestPlanRows(
            [employee(7)],
            [CALLS],
            {},
            DATE,
            { 7: { calls_done: 5 } },
            { 7: 'failed' },
        );
        expect(row?.cells[0]).toMatchObject({ plan: 5 });
        expect(row?.cells[0]?.planGap).toBeUndefined();
    });

    it('итог: чей-то план неизвестен — суммы плана нет', () => {
        const rows = buildDigestPlanRows(
            [employee(7), employee(8)],
            [CALLS],
            {},
            DATE,
            { 7: { calls_done: 5 } },
            { 8: 'failed' },
        );
        expect(aggregateDigestPlanCells([CALLS], rows)[0]).toMatchObject({
            plan: null,
            planGap: 'failed',
            fact: 40,
        });
    });
});

describe('buildDigestPlanRatingBoards — чьи-то планы дня неизвестны', () => {
    it('у доски причина: пустой рейтинг — не «план не задан никому»', () => {
        const rows = buildDigestPlanRows(
            [employee(7), employee(8)],
            [CALLS],
            {},
            DATE,
            {},
            { 7: 'failed', 8: 'failed' },
        );
        const [board] = buildDigestPlanRatingBoards([CALLS], rows);
        expect(board).toMatchObject({
            entries: [],
            participants: 0,
            planGap: 'failed',
        });
    });

    it('известные в рейтинге, причина про остальных — у доски', () => {
        const rows = buildDigestPlanRows(
            [employee(7), employee(8)],
            [CALLS],
            {},
            DATE,
            { 7: { calls_done: 5 } },
            { 8: 'failed' },
        );
        const [board] = buildDigestPlanRatingBoards([CALLS], rows);
        expect(board?.entries.map(entry => entry.userId)).toEqual([7]);
        expect(board?.planGap).toBe('failed');
    });

    it('все планы пришли — причины нет', () => {
        const rows = buildDigestPlanRows(
            [employee(7)],
            [CALLS],
            {},
            DATE,
            { 7: { calls_done: 5 } },
            {},
        );
        const [board] = buildDigestPlanRatingBoards([CALLS], rows);
        expect(board?.planGap).toBeUndefined();
    });
});
