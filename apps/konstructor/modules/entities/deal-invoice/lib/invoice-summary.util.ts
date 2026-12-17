import type { DealInvoice } from '../model';

export interface InvoicesSummary {
    /** Действующие счета: не аннулированные и не заменённые новой версией. */
    total: number;
    /** Аннулированные счета (отдельно от действующих). */
    cancelledCount: number;
    /** Действующих счетов, ожидающих оплаты (включая оплаченные частично). */
    pendingCount: number;
    /** Сумма к оплате: неоплаченные счета целиком, частично оплаченные на остаток. */
    pendingSum: number;
    /** Сумма поступившей оплаты по всем версиям, кроме аннулированных. */
    paidSum: number;
}

type SummaryInput = Pick<DealInvoice, 'status' | 'superseded' | 'sum' | 'paidSum'>;

const roundKopecks = (value: number): number => Math.round(value * 100) / 100;

/** Сколько по счёту оплачено: оплаченный без суммы оплаты считается оплаченным целиком. */
const paidOf = (invoice: SummaryInput): number => {
    if (invoice.status === 'paid') return invoice.paidSum ?? invoice.sum;
    if (invoice.status === 'partial') return invoice.paidSum ?? 0;
    return 0;
};

/**
 * Итог по счетам сделки.
 *  - «Оплачено»: деньги по всем версиям, кроме аннулированных, и по заменённым
 *    тоже: оплата заменённой версии остаётся оплатой.
 *  - «Ожидают оплаты» и «Всего»: только действующие счета, то есть
 *    неаннулированные и не заменённые. У частично оплаченного к ожидающим идёт
 *    остаток.
 *  - Аннулированные считаются отдельным числом.
 */
export const summarizeInvoices = (invoices: readonly SummaryInput[]): InvoicesSummary => {
    let total = 0;
    let cancelledCount = 0;
    let pendingCount = 0;
    let pendingSum = 0;
    let paidSum = 0;
    for (const invoice of invoices) {
        if (invoice.status === 'cancelled') {
            cancelledCount += 1;
            continue;
        }
        const paid = paidOf(invoice);
        paidSum += paid;
        if (invoice.superseded) continue;
        total += 1;
        if (invoice.status === 'paid') continue;
        pendingCount += 1;
        pendingSum += Math.max(invoice.sum - paid, 0);
    }
    return {
        total,
        cancelledCount,
        pendingCount,
        pendingSum: roundKopecks(pendingSum),
        paidSum: roundKopecks(paidSum),
    };
};
