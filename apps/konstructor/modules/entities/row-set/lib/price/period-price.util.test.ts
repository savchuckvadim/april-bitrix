import { describe, expect, it } from 'vitest';
import type { KContract } from '../../../catalog';
import { applyCommercialEdit } from './commercial-edit.util';
import { calcPeriodPrice, currentMonthPrice, makeRowPrice } from './period-price.util';

const contract = (durationMonths: number): KContract =>
    ({
        code: 'licTwoYears',
        kind: 'lic',
        name: 'Лицензионный 2 года',
        productName: '',
        shortName: 'мес.',
        durationMonths,
        discount: 1,
        bitrixItemId: 1,
        measure: { id: 1, code: 39, name: 'Месяц', shortName: 'мес.', fullName: 'Месяц' },
        order: 1,
    }) as KContract;

describe('цена за период договора', () => {
    it('считает месячную цену делением на срок', () => {
        const price = calcPeriodPrice({
            monthBase: 1000,
            contract: contract(24),
            withTax: false,
        });
        expect(price.month).toBe(1000);
        expect(price.base).toBe(24000);
    });

    it('нулевой срок не даёт NaN', () => {
        // Регресс: prepayment терялся при сборке init (связь читалась под
        // неверным именем) и приходил нулём — base/0 давало NaN, которое
        // текло в сумму строки и в документы.
        const price = calcPeriodPrice({
            monthBase: 1000,
            contract: contract(0),
            withTax: false,
        });
        expect(Number.isNaN(price.month)).toBe(false);
        expect(price.month).toBe(0);
    });
});

describe('цена месяца со скидкой', () => {
    const rowPrice = (durationMonths: number, monthBase: number) => {
        const rowContract = { ...contract(durationMonths), measure: { id: 1, code: 1, name: 'мес.' } } as unknown as KContract;
        return makeRowPrice(calcPeriodPrice({ monthBase, contract: rowContract, withTax: false }), rowContract, 9);
    };

    it('скидка 100 %: месяц тоже ноль, прайсовая цена месяца остаётся', () => {
        // сделка 22396: экран «Договор» показывал 21 899 ₽ в месяц при нулевой сумме
        const price = applyCommercialEdit(rowPrice(1, 21899), { kind: 'discountPercent', value: 0 });
        expect(price.sum).toBe(0);
        expect(currentMonthPrice(price)).toBe(0);
        expect(price.month).toBe(21899);
    });

    it('лицензия на 6 месяцев со скидкой 10 %: месяц считается от цены со скидкой', () => {
        const price = applyCommercialEdit(rowPrice(6, 12608), { kind: 'discountPercent', value: 0.9 });
        expect(price.current).toBe(68083.2);
        expect(currentMonthPrice(price)).toBe(11347.2);
    });
});

describe('академия «на срок» и налог поставщика', () => {
    const abon = { ...contract(12), kind: 'abon' } as KContract;
    const input = { monthBase: 2400, academyMonthQuantity: 12 };

    it('поставщик с налогом: ×1.05', () => {
        expect(calcPeriodPrice({ ...input, contract: abon, withTax: true }).base).toBe(2520);
    });
    it('поставщик без налога: без налога', () => {
        expect(calcPeriodPrice({ ...input, contract: abon, withTax: false }).base).toBe(2400);
    });
    it('лицензионный договор: без налога', () => {
        expect(calcPeriodPrice({ ...input, contract: contract(12), withTax: true }).base).toBe(2400);
    });
});
