import { describe, expect, it } from 'vitest';
import { catalog } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import type { OfferClientType } from '../../../document-payload';
import type { RowSet } from '../../../row-set';
import type { ContractDealFieldValues } from '../../model/types';
import { generalOf } from '../__fixtures__/contract-general';
import { contractSumsOf } from '../contract-sums.util';
import { buildContractTermPlan } from '../contract-term-plan.util';

const sumsOf = (
    general: RowSet,
    { clientType = 'org', dealFields = {} }: { clientType?: string; dealFields?: ContractDealFieldValues } = {},
) => {
    const plan = buildContractTermPlan({
        catalog,
        general,
        clientType: clientType as OfferClientType,
        dealFields,
        formMonths: null,
        provider: null,
    });
    if (!plan) throw new Error('нет плана договора');
    return contractSumsOf(plan);
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const tenMonths = { contract_start: '2027-01-01', contract_end: '2027-10-31' };

describe('суммы договора услуг', () => {
    const unit = generalOf('internet').rows[0]!.price.current;

    it('срок берётся из дат договора', () => {
        expect(sumsOf(generalOf('internet', 3), { dealFields: tenMonths })).toEqual({
            month: unit,
            full: round2(unit * 3),
            period: round2(unit * 10),
            periodMonths: 10,
        });
    });

    it('дат нет — сумма за год', () => {
        expect(sumsOf(generalOf('internet', 3))).toMatchObject({ period: round2(unit * 12), periodMonths: 12 });
    });

    it('бюджетная организация: срок тот же, что уйдёт в договор', () => {
        const budget = { clientType: 'org_state' };
        expect(sumsOf(generalOf('internet', 5), budget)).toMatchObject({
            period: round2(unit * 5),
            periodMonths: 5,
        });
        expect(sumsOf(generalOf('internet', 5), { ...budget, dealFields: tenMonths })).toMatchObject({
            period: round2(unit * 10),
            periodMonths: 10,
        });
    });

    it('ручная цена итога набора меняет все суммы, как в самом договоре', () => {
        const general = generalOf('internet', 2);
        const price = general.rows[0]!.price;
        const manual = { ...general, collapsed: true, totalPrice: { ...price, current: 5000, sum: 10000, month: 5000 } };
        expect(sumsOf(manual)).toEqual({ month: 5000, full: 10000, period: 60000, periodMonths: 12 });
    });
});

describe('суммы лицензии и абонемента', () => {
    it.each(['licYear', 'abonHalf'])('%s: сумма по договору — цена всего количества, даты её не меняют', code => {
        const general = generalOf(code, 4);
        const price = general.rows[0]!.price;
        const months = catalog.contracts.byCode[code]!.durationMonths;
        expect(sumsOf(general, { dealFields: tenMonths })).toEqual({
            month: round2(price.current / months),
            full: round2(price.sum),
            period: round2(price.sum),
            periodMonths: null,
        });
    });
});
