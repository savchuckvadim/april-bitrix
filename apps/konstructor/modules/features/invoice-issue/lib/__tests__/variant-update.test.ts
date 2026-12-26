import { describe, expect, it } from 'vitest';
import type { DealInvoice } from '@/modules/entities/deal-invoice';
import { isCancelOldChecked, variantIssuedInvoices, variantUpdateWarning } from '../variant-update.util';

const invoice = (patch: Partial<DealInvoice>): DealInvoice =>
    ({ id: 'i', number: '12', variantSmartId: 7, status: 'issued', superseded: false, ...patch }) as DealInvoice;

describe('«Аннулировать прежний неоплаченный счёт» по умолчанию', () => {
    it('«Изменить текущий вариант»: отметка стоит — это исправление ошибки', () => {
        expect(isCancelOldChecked({ mark: null, choiceKey: 'g', plan: 'update-current' })).toBe(true);
    });

    it('счёт по варианту как есть: снята, как раньше', () => {
        expect(isCancelOldChecked({ mark: null, choiceKey: 'g', plan: 'current' })).toBe(false);
    });

    it('отметка менеджера для этих наборов важнее умолчания; для других наборов — умолчание', () => {
        expect(isCancelOldChecked({ mark: { key: 'g', checked: false }, choiceKey: 'g', plan: 'update-current' })).toBe(false);
        expect(isCancelOldChecked({ mark: { key: 'g', checked: true }, choiceKey: 'g', plan: 'current' })).toBe(true);
        expect(isCancelOldChecked({ mark: { key: 'g', checked: false }, choiceKey: 'g+1', plan: 'update-current' })).toBe(true);
    });
});

describe('строка о счетах варианта по прежней сборке', () => {
    it('берутся действующие счета этого варианта', () => {
        const items = [
            invoice({ id: 'a', number: '12' }),
            invoice({ id: 'b', number: '13', status: 'paid' }),
            invoice({ id: 'c', number: '14', status: 'cancelled' }),
            invoice({ id: 'd', number: '15', superseded: true }),
            invoice({ id: 'e', number: '16', variantSmartId: 8 }),
        ];
        expect(variantIssuedInvoices(items, 7).map(item => item.number)).toEqual(['12', '13']);
        expect(variantIssuedInvoices(items, null)).toEqual([]);
    });

    it('один счёт, несколько, ни одного', () => {
        expect(variantUpdateWarning([{ number: '12' }])).toBe(
            'По варианту уже выставлен счёт № 12: если его не аннулировать, в журнале он получит пометку «Состав счёта расходится с нынешним набором».',
        );
        expect(variantUpdateWarning([{ number: '12' }, { number: '13' }])).toBe(
            'По варианту уже выставлены счета № 12, 13: если их не аннулировать, в журнале они получат пометку «Состав счёта расходится с нынешним набором».',
        );
        expect(variantUpdateWarning([])).toBeNull();
    });
});
