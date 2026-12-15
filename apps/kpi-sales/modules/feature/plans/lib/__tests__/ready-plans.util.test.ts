import { describe, expect, it } from 'vitest';
import { planForRange } from '../plan-period.util';
import {
    parsePlanPeriod,
    pickReadyPlans,
    readyPlanValue,
    readyPlansByUser,
    readyPlansKey,
    resolvePlanValue,
} from '../ready-plans.util';

/*
 * Готовые планы периода (планы по дням): фронт берёт числа бэка и только
 * округляет до сотых; при выключенных — прежний пересчёт цели.
 */

const PLANS = {
    from: '2026-12-01',
    to: '2026-12-31',
    users: [
        {
            userId: 25,
            values: [
                { code: 'calls_done', plan: 104.761905 },
                { code: 'sales_count', plan: null },
            ],
        },
    ],
};

const indicator = { code: 'calls_done', periodType: 'month' as const };

describe('разбор поля plans', () => {
    it('ответ отчёта с планами — планы периода', () => {
        expect(
            pickReadyPlans({ status: 'ready', data: [], plans: PLANS }),
        ).toEqual(PLANS);
    });

    it('нет поля или мусор — null; битые строки отбрасываются', () => {
        expect(pickReadyPlans({ status: 'ready', data: [] })).toBeNull();
        expect(pickReadyPlans(null)).toBeNull();
        expect(
            parsePlanPeriod({ from: '2026-12-01', to: 5, users: [] }),
        ).toBeNull();
        expect(
            parsePlanPeriod({
                from: '2026-12-01',
                to: '2026-12-31',
                users: [
                    { userId: 'x', values: [] },
                    {
                        userId: 7,
                        values: [
                            { code: 'calls_done', plan: 'много' },
                            { plan: 3 },
                        ],
                    },
                ],
            }),
        ).toEqual({
            from: '2026-12-01',
            to: '2026-12-31',
            users: [
                { userId: 7, values: [{ code: 'calls_done', plan: null }] },
            ],
        });
    });

    it('в стор — сотрудник → код → план', () => {
        expect(readyPlansByUser(PLANS)).toEqual({
            25: { calls_done: 104.761905, sales_count: null },
        });
        expect(readyPlansKey('2026-12-01', '2026-12-31')).toBe(
            '2026-12-01|2026-12-31',
        );
    });
});

describe('план ячейки', () => {
    const ready = readyPlansByUser(PLANS);

    it('планы по дням: готовое число до сотых, не задан — null', () => {
        expect(readyPlanValue(ready, 25, 'calls_done')).toBe(104.76);
        expect(readyPlanValue(ready, 25, 'sales_count')).toBeNull();
        expect(readyPlanValue(ready, 99, 'calls_done')).toBeNull();
    });

    it('планы по дням: цель из полей не используется, планов ещё нет — плана нет', () => {
        expect(
            resolvePlanValue(
                ready,
                25,
                indicator,
                3100,
                '2026-12-01',
                '2026-12-31',
            ),
        ).toBe(104.76);
        expect(
            resolvePlanValue(
                {},
                25,
                indicator,
                3100,
                '2026-12-01',
                '2026-12-31',
            ),
        ).toBeNull();
    });

    it('план ноль по дням (весь период не было) — ноль, а не «не задан»', () => {
        const zero = { 25: { calls_done: 0 } };
        expect(
            resolvePlanValue(
                zero,
                25,
                indicator,
                null,
                '2026-12-01',
                '2026-12-31',
            ),
        ).toBe(0);
    });

    it('выключены — прежний пересчёт цели, не задана или ≤ 0 — нет плана', () => {
        expect(
            resolvePlanValue(
                undefined,
                25,
                indicator,
                3100,
                '2026-12-01',
                '2026-12-10',
            ),
        ).toBe(planForRange(3100, 'month', '2026-12-01', '2026-12-10'));
        expect(
            resolvePlanValue(
                undefined,
                25,
                indicator,
                null,
                '2026-12-01',
                '2026-12-10',
            ),
        ).toBeNull();
        expect(
            resolvePlanValue(
                undefined,
                25,
                indicator,
                0,
                '2026-12-01',
                '2026-12-10',
            ),
        ).toBeNull();
    });
});
