import { describe, expect, it } from 'vitest';
import { DEFAULT_CONVERSION_CHAIN } from '@/modules/feature/report-conversions/lib/conversion-catalog';
import type { ReadyPlansByUser } from '@/modules/feature/plans';
import type { PlanFactSource } from '@/modules/feature/plans/model';
import {
    userReportNeedsCallings,
    userReportPlanSources,
} from '../user-report-demands.util';

/*
 * Страница сотрудника заявляет командные звонки только когда их реально
 * читают: звонковый план сотрудника или звонковые показатели в
 * merged-цепочке. Иначе — лишний тяжёлый расчёт по всей команде.
 */

const sources = (...items: PlanFactSource[]): ReadonlySet<PlanFactSource> =>
    new Set(items);
const CHAIN_WITH_CALLS = ['30', 'presentation_done', 'ev_success_done'];

describe('userReportNeedsCallings', () => {
    it('звонковый план сотрудника — нужны', () => {
        expect(
            userReportNeedsCallings({
                plansVisible: true,
                planSources: sources('calling'),
                mergedCodes: DEFAULT_CONVERSION_CHAIN,
            }),
        ).toBe(true);
    });

    it('звонковый показатель на портале есть, плана у сотрудника нет, цепочка по умолчанию — не нужны', () => {
        expect(
            userReportNeedsCallings({
                plansVisible: true,
                planSources: sources('kpi'),
                mergedCodes: DEFAULT_CONVERSION_CHAIN,
            }),
        ).toBe(false);
    });

    it('планы скрыты (нет доступа или не настроены) — звонковый план не в счёт', () => {
        expect(
            userReportNeedsCallings({
                plansVisible: false,
                planSources: sources('calling'),
                mergedCodes: DEFAULT_CONVERSION_CHAIN,
            }),
        ).toBe(false);
    });

    it('в merged-цепочке есть звонковые показатели — нужны и без планов', () => {
        expect(
            userReportNeedsCallings({
                plansVisible: false,
                planSources: sources(),
                mergedCodes: CHAIN_WITH_CALLS,
            }),
        ).toBe(true);
    });
});

/*
 * Планы по дням: цели из полей пользователя не грузятся (targetsByUser
 * пуст), плитки «Планов» берут готовые планы периода. Звонки заявляются по
 * тем же готовым планам — иначе ячейка «Звонки» висит «—» со скелетоном.
 */

const USER_ID = 25;
const INDICATORS = [
    { code: 'calls_done', factSource: 'kpi' },
    { code: 'calls_over_30s', factSource: 'calling' },
] as const;

/** Решение о звонках при планах по дням: целей нет, цепочка по умолчанию. */
const needsCallingsByDay = (plansByDay: ReadyPlansByUser): boolean =>
    userReportNeedsCallings({
        plansVisible: true,
        planSources: userReportPlanSources({
            userId: USER_ID,
            indicators: INDICATORS,
            targets: undefined,
            plansByDay,
        }),
        mergedCodes: DEFAULT_CONVERSION_CHAIN,
    });

describe('userReportPlanSources: планы по дням', () => {
    it('звонковая норма в готовых планах — звонки запрашиваются', () => {
        expect(
            needsCallingsByDay({
                [USER_ID]: { calls_done: 40, calls_over_30s: 20 },
            }),
        ).toBe(true);
    });

    it('в готовых планах звонковой нормы нет — звонки не нужны', () => {
        expect(
            needsCallingsByDay({
                [USER_ID]: { calls_done: 40 },
            }),
        ).toBe(false);
    });

    it('звонковый план ноль или не задан — звонки не нужны', () => {
        expect(
            needsCallingsByDay({
                [USER_ID]: { calls_done: 40, calls_over_30s: 0 },
            }),
        ).toBe(false);
        expect(
            needsCallingsByDay({
                [USER_ID]: { calls_done: 40, calls_over_30s: null },
            }),
        ).toBe(false);
    });

    it('готовые планы периода ещё не пришли — пока не нужны', () => {
        expect(needsCallingsByDay({})).toBe(false);
    });

    it('готовые планы важнее целей: при планах по дням старые цели не читаются', () => {
        expect(
            userReportPlanSources({
                userId: USER_ID,
                indicators: INDICATORS,
                targets: { calls_over_30s: 20 },
                plansByDay: { [USER_ID]: { calls_done: 40 } },
            }).has('calling'),
        ).toBe(false);
    });

    it('планы по дням выключены — как раньше, по целям сотрудника', () => {
        expect(
            userReportPlanSources({
                userId: USER_ID,
                indicators: INDICATORS,
                targets: { calls_over_30s: 20 },
                plansByDay: undefined,
            }).has('calling'),
        ).toBe(true);
    });
});
