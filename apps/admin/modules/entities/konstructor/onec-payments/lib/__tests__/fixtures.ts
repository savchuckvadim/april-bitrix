import type { OnecInvoiceCandidate, OnecPayment, OnecPaymentAllocation } from '../../model';

/** Кандидат на привязку с разумными значениями по умолчанию. */
export const candidate = (over: Partial<OnecInvoiceCandidate> = {}): OnecInvoiceCandidate => ({
    id: 'c1',
    number: '112-6813',
    version: 1,
    superseded: false,
    dealId: 37898,
    sum: 1000,
    paidSum: null,
    status: 'issued',
    complectTitle: null,
    supplyTitle: null,
    clientInn: null,
    issuedAt: '2026-12-13',
    ...over,
});

/** Доля операции на счёте. */
export const allocation = (over: Partial<OnecPaymentAllocation> = {}): OnecPaymentAllocation => ({
    id: 'c1',
    number: '112-6813',
    version: 2,
    dealId: 37898,
    sum: 1000,
    allocated: 1000,
    invoiceStatus: 'paid',
    ...over,
});

/** Операция оплаты: по умолчанию спорное проведённое поступление на 1000 ₽. */
export const payment = (over: Partial<OnecPayment> = {}): OnecPayment => ({
    operationId: 'op-1',
    paymentId: 'pay-1',
    status: 'paid',
    state: 'unmatched',
    sum: 1000,
    allocations: [],
    matchType: null,
    error: null,
    receivedAt: '2026-12-13T09:15:02.000Z',
    processedAt: null,
    number: '245',
    paymentDate: '2026-12-13',
    inn: '7708450296',
    orgInn: null,
    purpose: 'Оплата по счёту 112-6813',
    refs: [],
    candidates: [],
    ...over,
});
