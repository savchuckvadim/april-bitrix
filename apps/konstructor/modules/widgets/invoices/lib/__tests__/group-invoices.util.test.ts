import { describe, expect, it } from 'vitest';
import { groupInvoices, NO_VARIANT_GROUP_TITLE } from '../group-invoices.util';
import { makeInvoice } from '@/modules/entities/deal-invoice/lib/__tests__/fixtures';

const titleOf = (id: number) => `Вариант ${id}`;

const invoices = [
    makeInvoice({ id: 'a', variantSmartId: 5 }),
    makeInvoice({ id: 'b', variantSmartId: 7 }),
    makeInvoice({ id: 'c', variantSmartId: null }),
    makeInvoice({ id: 'd', variantSmartId: 5 }),
];

const base = { invoices, openVariantSmartId: 7, hasVariantSmart: true, scope: 'all' as const, titleOf };

describe('groupInvoices', () => {
    it('группа открытого варианта первая и помечена текущей; «Без варианта» последняя', () => {
        const groups = groupInvoices(base);
        expect(groups.map(group => group.title)).toEqual(['Вариант 7', 'Вариант 5', NO_VARIANT_GROUP_TITLE]);
        expect(groups.map(group => group.isCurrent)).toEqual([true, false, false]);
        expect(groups[1]?.invoices.map(invoice => invoice.id)).toEqual(['a', 'd']);
    });

    it('открытого варианта нет — порядок по самому свежему счёту, текущей нет', () => {
        const groups = groupInvoices({ ...base, openVariantSmartId: null });
        expect(groups.map(group => group.variantSmartId)).toEqual([5, 7, null]);
        expect(groups.some(group => group.isCurrent)).toBe(false);
    });

    it('режим «Текущий» оставляет только открытый вариант', () => {
        const groups = groupInvoices({ ...base, scope: 'current' });
        expect(groups.map(group => group.variantSmartId)).toEqual([7]);
    });

    it('режим «Текущий» у варианта без счетов — групп нет; без открытого варианта ничего не отсекает', () => {
        expect(groupInvoices({ ...base, scope: 'current', openVariantSmartId: 99 })).toEqual([]);
        expect(groupInvoices({ ...base, scope: 'current', openVariantSmartId: null })).toHaveLength(3);
    });

    it('портал без смарта вариантов — один плоский список без заголовка', () => {
        const groups = groupInvoices({ ...base, hasVariantSmart: false });
        expect(groups).toHaveLength(1);
        expect(groups[0]?.title).toBeNull();
        expect(groups[0]?.invoices).toHaveLength(4);
    });

    it('счетов нет — групп нет', () => {
        expect(groupInvoices({ ...base, invoices: [] })).toEqual([]);
        expect(groupInvoices({ ...base, invoices: [], hasVariantSmart: false })).toEqual([]);
    });
});
