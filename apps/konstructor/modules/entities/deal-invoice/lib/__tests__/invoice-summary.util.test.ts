import { describe, expect, it } from 'vitest';
import { summarizeInvoices } from '../invoice-summary.util';
import { makeInvoice } from './fixtures';

describe('summarizeInvoices', () => {
    it('ожидающие и оплаченные считаются раздельно; частичная оплата делит счёт', () => {
        const summary = summarizeInvoices([
            makeInvoice({ id: '1', status: 'issued', sum: 10000 }),
            makeInvoice({ id: '2', status: 'partial', sum: 8000, paidSum: 3000 }),
            makeInvoice({ id: '3', status: 'paid', sum: 5000, paidSum: 5000 }),
        ]);
        expect(summary).toEqual({ total: 3, cancelledCount: 0, pendingCount: 2, pendingSum: 15000, paidSum: 8000 });
    });

    it('аннулированные в суммы и в «Всего» не входят и считаются отдельным числом', () => {
        const summary = summarizeInvoices([
            makeInvoice({ id: '1', status: 'cancelled', sum: 7000 }),
            makeInvoice({ id: '2', status: 'issued', sum: 1000 }),
        ]);
        expect(summary).toEqual({ total: 1, cancelledCount: 1, pendingCount: 1, pendingSum: 1000, paidSum: 0 });
    });

    it('заменённая версия не ждёт оплаты и не считается в «Всего», но её оплата остаётся оплатой', () => {
        const summary = summarizeInvoices([
            makeInvoice({ id: '1', status: 'issued', superseded: true, sum: 9000 }),
            makeInvoice({ id: '2', status: 'paid', superseded: true, sum: 4000, paidSum: 4000 }),
            makeInvoice({ id: '3', status: 'partial', superseded: true, sum: 6000, paidSum: 2500 }),
            makeInvoice({ id: '4', status: 'issued', sum: 1000 }),
        ]);
        expect(summary).toEqual({ total: 1, cancelledCount: 0, pendingCount: 1, pendingSum: 1000, paidSum: 6500 });
    });

    it('оплачен без суммы оплаты — берётся сумма счёта; пустой список — нули', () => {
        expect(summarizeInvoices([makeInvoice({ status: 'paid', sum: 6500, paidSum: null })]).paidSum).toBe(6500);
        expect(summarizeInvoices([])).toEqual({
            total: 0,
            cancelledCount: 0,
            pendingCount: 0,
            pendingSum: 0,
            paidSum: 0,
        });
    });

    it('переплата частично оплаченного не уходит в минус', () => {
        expect(
            summarizeInvoices([makeInvoice({ status: 'partial', sum: 100, paidSum: 150 })]).pendingSum,
        ).toBe(0);
    });
});
