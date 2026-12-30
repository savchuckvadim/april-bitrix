import { describe, expect, it } from 'vitest';
import type { OfferClientType } from '../../../document-payload';
import { catalog } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { generalOf } from '../__fixtures__/contract-general';
import { contractCostOf, mergeContractTermPlans } from '../common-contract-plan.util';
import { buildContractTermPlan, type ContractTermPlan } from '../contract-term-plan.util';

/** Общий договор стоит столько, сколько его варианты вместе; срок у них один. */

const planOf = (contractCode: string, quantity: number, clientType: OfferClientType = 'org'): ContractTermPlan => {
    const plan = buildContractTermPlan({
        catalog,
        general: generalOf(contractCode, quantity),
        clientType,
        dealFields: {},
        formMonths: null,
        provider: null,
    });
    if (!plan) throw new Error(`нет плана для договора ${contractCode}`);
    return plan;
};

describe('план общего договора', () => {
    it('суммы вариантов складываются, срок и вид договора общие', () => {
        const first = planOf('internet', 6);
        const second: ContractTermPlan = { ...first, monthSum: 1000.55, total: 6003.3, fullSum: 6003.3 };
        const merged = mergeContractTermPlans([first, second]);
        expect(merged).toMatchObject({ variant: first.variant, months: 6 });
        expect(merged?.monthSum).toBeCloseTo(first.monthSum + 1000.55, 2);
        expect(merged?.total).toBeCloseTo((first.monthSum + 1000.55) * 6, 2);
        expect(merged?.fullSum).toBeCloseTo(first.fullSum + 6003.3, 2);
    });

    it('лицензий у вариантов разное число: месяц общего договора считается от всей стоимости', () => {
        const merged = mergeContractTermPlans([planOf('licYear', 1), planOf('licYear', 3)]);
        const fullSum = Math.round(planOf('licYear', 1).fullSum * 4 * 100) / 100;
        expect(merged).toMatchObject({ months: 12, count: 1 });
        expect(merged?.fullSum).toBeCloseTo(fullSum, 2);
        expect(merged?.monthSum).toBeCloseTo(fullSum / 12, 2);
    });

    it('у варианта нет плана: общего плана тоже нет', () => {
        expect(mergeContractTermPlans([planOf('internet', 6), null])).toBeNull();
        expect(mergeContractTermPlans([])).toBeNull();
    });

    it('срок не определён: общей стоимости нет', () => {
        const plan: ContractTermPlan = { ...planOf('internet', 6), months: null, total: null };
        expect(mergeContractTermPlans([plan, plan])?.total).toBeNull();
    });
});

describe('стоимость договора по плану', () => {
    it('услуги: сумма в месяц на срок', () => {
        const plan = planOf('internet', 6);
        expect(contractCostOf(plan)).toBe(plan.total);
    });

    it('абонемент: цена всего срока', () => {
        const plan = planOf('abonYear', 1);
        expect(plan.variant).toBe('product-term');
        expect(contractCostOf(plan)).toBe(plan.fullSum);
    });
});
