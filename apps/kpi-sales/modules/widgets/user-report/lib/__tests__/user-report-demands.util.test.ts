import { describe, expect, it } from 'vitest';
import { DEFAULT_CONVERSION_CHAIN } from '@/modules/feature/report-conversions/lib/conversion-catalog';
import type { PlanFactSource } from '@/modules/feature/plans/model';
import { userReportNeedsCallings } from '../user-report-demands.util';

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
