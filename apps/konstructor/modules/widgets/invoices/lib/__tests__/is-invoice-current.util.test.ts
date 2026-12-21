import { describe, expect, it } from 'vitest';
import { getInvoiceFreshness, type CompareSet } from '../is-invoice-current.util';

const invoice = {
    supplyTitle: 'Интернет 1 ОД',
    contractType: 'abon',
    sum: 12500,
    rows: [
        { name: 'Гарант-Офис', quantity: 1, sum: 10000 },
        { name: 'Консалтинг', quantity: 5, sum: 2500 },
    ],
};

const same: CompareSet = {
    sum: 12500,
    rows: [
        { name: 'Гарант-Офис', quantity: 1, sum: 10000 },
        { name: 'Консалтинг', quantity: 5, sum: 2500 },
    ],
};

describe('getInvoiceFreshness', () => {
    it('состав совпал — актуален', () => {
        expect(getInvoiceFreshness(invoice, same)).toBe('current');
    });

    it('регистр, пробелы по краям и порядок строк не различаются', () => {
        const shuffled: CompareSet = {
            sum: 12500,
            rows: [
                { name: '  консалтинг ', quantity: 5, sum: 2500 },
                { name: 'ГАРАНТ-ОФИС', quantity: 1, sum: 10000 },
            ],
        };
        expect(getInvoiceFreshness(invoice, shuffled)).toBe('current');
    });

    it('итог с допуском в копейку', () => {
        expect(getInvoiceFreshness(invoice, { ...same, sum: 12500.01 })).toBe('current');
        expect(getInvoiceFreshness(invoice, { ...same, sum: 12500.02 })).toBe('differs');
    });

    it('отличается названием строки', () => {
        const other = { ...same, rows: [same.rows[0]!, { name: 'Экспертный консалтинг', quantity: 5, sum: 2500 }] };
        expect(getInvoiceFreshness(invoice, other)).toBe('differs');
    });

    it('отличается количеством', () => {
        const other = { ...same, rows: [same.rows[0]!, { name: 'Консалтинг', quantity: 6, sum: 2500 }] };
        expect(getInvoiceFreshness(invoice, other)).toBe('differs');
    });

    it('отличается суммой строки', () => {
        const other = { ...same, rows: [{ name: 'Гарант-Офис', quantity: 1, sum: 9000 }, same.rows[1]!] };
        expect(getInvoiceFreshness(invoice, other)).toBe('differs');
    });

    it('в наборе стало больше или меньше строк', () => {
        expect(getInvoiceFreshness(invoice, { ...same, rows: [same.rows[0]!] })).toBe('differs');
        expect(
            getInvoiceFreshness(invoice, { ...same, rows: [...same.rows, { name: 'Доп', quantity: 1, sum: 1 }] }),
        ).toBe('differs');
    });

    it('сравнить не с чем — метки нет', () => {
        expect(getInvoiceFreshness(invoice, null)).toBe('unknown');
        expect(getInvoiceFreshness(invoice, { sum: 0, rows: [] })).toBe('unknown');
        expect(getInvoiceFreshness({ ...invoice, sum: 0, rows: [] }, same)).toBe('unknown');
    });

    it('строки с пустым названием не участвуют ни с одной стороны', () => {
        const blank = { name: '  ', quantity: 1, sum: 0 };
        expect(
            getInvoiceFreshness({ ...invoice, rows: [...invoice.rows, blank] }, same),
        ).toBe('current');
        expect(getInvoiceFreshness(invoice, { ...same, rows: [...same.rows, blank] })).toBe('current');
        expect(getInvoiceFreshness({ ...invoice, rows: [blank] }, same)).toBe('unknown');
    });

    it('поставка и договор сверяются, когда известны с обеих сторон', () => {
        expect(getInvoiceFreshness(invoice, { ...same, supplyTitle: 'интернет 1 од ' })).toBe('current');
        expect(getInvoiceFreshness(invoice, { ...same, supplyTitle: 'Флэш' })).toBe('differs');
        expect(getInvoiceFreshness(invoice, { ...same, contractType: 'lic' })).toBe('differs');
        expect(getInvoiceFreshness(invoice, { ...same, supplyTitle: null, contractType: null })).toBe('current');
        expect(getInvoiceFreshness({ ...invoice, supplyTitle: null }, { ...same, supplyTitle: 'Флэш' })).toBe(
            'current',
        );
    });
});
