import { describe, expect, it } from 'vitest';
import { catalog } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import type { OfferClientType } from '../../../document-payload';
import { createSet } from '../../../row-set';
import { generalOf } from '../__fixtures__/contract-general';
import { buildContractTermPlan, type ContractTermPlanInput } from '../contract-term-plan.util';

/**
 * План срока и сумм договора: вариант по виду договора и типу клиента, срок
 * бюджетника по порядку источников, суммы в месяц по цене единицы.
 */

const planOf = (patch: Partial<ContractTermPlanInput> & { contractCode?: string; quantity?: number } = {}) => {
    const { contractCode = 'internet', quantity = 1, ...input } = patch;
    return buildContractTermPlan({
        catalog,
        general: generalOf(contractCode, quantity),
        clientType: 'org_state' as OfferClientType,
        dealFields: {},
        formMonths: null,
        provider: { name: 'Гарант-Сервис', withTax: false },
        ...input,
    });
};

const unitPriceOf = (contractCode: string): number => generalOf(contractCode).rows[0]!.price.current;

describe('бюджетная организация и договор услуг', () => {
    it('срок по датам договора, общая стоимость = сумма в месяц × срок', () => {
        const plan = planOf({ dealFields: { contract_start: '2026-11-01', contract_end: '2027-10-31' } });
        expect(plan).toMatchObject({ variant: 'budget-service', contractKind: 'service', months: 12 });
        expect(plan?.term).toMatchObject({ source: 'dates', months: 12 });
        expect(plan?.monthSum).toBe(unitPriceOf('internet'));
        expect(plan?.total).toBe(Math.round(unitPriceOf('internet') * 12 * 100) / 100);
    });

    it('сумма в месяц считается за единицу: количество товара её не умножает', () => {
        const single = planOf({ quantity: 1 });
        const many = planOf({ quantity: 6 });
        expect(many?.monthSum).toBe(single?.monthSum);
        expect(many?.quantity).toBe(6);
    });

    it('дат нет: срок из поля формы, затем из количества товара', () => {
        expect(planOf({ formMonths: '18', quantity: 5 })).toMatchObject({ months: 18, term: { source: 'form' } });
        expect(planOf({ formMonths: null, quantity: 5 })).toMatchObject({ months: 5, term: { source: 'quantity' } });
        expect(planOf({ formMonths: '', quantity: 5 })).toMatchObject({ months: 5, term: { source: 'quantity' } });
    });

    it('даты побеждают поле формы', () => {
        const plan = planOf({
            dealFields: { contract_start: '2026-11-01', contract_end: '2027-04-30' },
            formMonths: '18',
            quantity: 5,
        });
        expect(plan).toMatchObject({ months: 6, term: { source: 'dates' } });
    });

    it('ручная цена итога набора учитывается как цена единицы', () => {
        const general = generalOf('internet');
        const manual = { ...general.rows[0]!.price, current: 999, sum: 999 };
        const plan = buildContractTermPlan({
            catalog,
            general: { ...general, totalPrice: manual },
            clientType: 'org_state',
            dealFields: {},
            formMonths: null,
            provider: null,
        });
        expect(plan?.monthSum).toBe(999);
        expect(plan?.provider).toBeNull();
    });
});

describe('остальные клиенты и договор услуг: аванс по количеству товара', () => {
    it.each<OfferClientType>(['org', 'ip', 'fiz'])('клиент %s: срок из количества, даты на него не влияют', clientType => {
        const plan = planOf({
            clientType,
            quantity: 3,
            dealFields: { contract_start: '2026-11-01', contract_end: '2027-10-31' },
        });
        expect(plan).toMatchObject({ variant: 'advance', months: 3, term: null });
        expect(plan?.total).toBe(Math.round(unitPriceOf('internet') * 3 * 100) / 100);
    });

    it('Проксима у бюджетника тоже договор услуг', () => {
        expect(planOf({ contractCode: 'proxima' })).toMatchObject({ variant: 'budget-service', contractKind: 'service' });
    });
});

describe('лицензия и абонемент: срок задаёт сам товар', () => {
    it('абонемент на год: 12 мес., сумма в месяц = цена единицы за год / 12', () => {
        const plan = planOf({ contractCode: 'abonYear', clientType: 'org' });
        expect(plan).toMatchObject({ variant: 'product-term', contractKind: 'abon', months: 12 });
        expect(plan?.monthSum).toBe(Math.round((unitPriceOf('abonYear') / 12) * 100) / 100);
    });

    it('лицензия на полгода у бюджетника: срок лицензии, вариант «срок из товара»', () => {
        expect(planOf({ contractCode: 'licHalf' })).toMatchObject({
            variant: 'product-term',
            contractKind: 'lic',
            months: 6,
            term: null,
        });
    });

    it('несколько лицензий на год действуют одновременно: срок один, растёт их число', () => {
        const [one, three] = [1, 3].map(quantity => planOf({ contractCode: 'licYear', clientType: 'org', quantity }));
        expect(one).toMatchObject({ months: 12, count: 1 });
        expect(three).toMatchObject({ months: 12, count: 3, quantity: 3 });
        expect(three?.monthSum).toBe(one?.monthSum);
        expect(three?.fullSum).toBeCloseTo(one!.fullSum * 3, 2);
    });

    it('абонементы идут подряд: два на полгода дают год', () => {
        const plan = planOf({ contractCode: 'abonHalf', clientType: 'org', quantity: 2 });
        expect(plan).toMatchObject({ variant: 'product-term', months: 12, count: 1 });
        expect(plan!.monthSum * 12).toBeCloseTo(plan!.fullSum, 0);
    });

    it('даты договора на срок не влияют, расчёт по ним сохраняется для пометки', () => {
        const plan = planOf({
            contractCode: 'licYear',
            dealFields: { contract_start: '2026-11-01', contract_end: '2027-04-30' },
        });
        expect(plan?.months).toBe(12);
        expect(plan?.datesTerm?.months).toBe(6);
    });
});

describe('исходные данные', () => {
    it('нет главной строки: плана нет', () => {
        expect(
            buildContractTermPlan({
                catalog,
                general: createSet('general', 'general'),
                clientType: 'org',
                dealFields: {},
                formMonths: null,
                provider: null,
            }),
        ).toBeNull();
    });

    it('поставщик и поле формы доезжают в план как есть', () => {
        const plan = planOf({ provider: { name: 'Гарант', withTax: true }, formMonths: '7' });
        expect(plan?.provider).toEqual({ name: 'Гарант', withTax: true });
        expect(plan?.formMonths).toBe('7');
    });
});
