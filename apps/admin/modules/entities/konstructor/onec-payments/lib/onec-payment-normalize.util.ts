import type {
    OnecInvoiceCandidate,
    OnecInvoiceCandidateRaw,
    OnecPayment,
    OnecPaymentPage,
    OnecPaymentPageRaw,
    OnecPaymentRaw,
    OnecPaymentRef,
    OnecPaymentRefRaw,
} from '../model';

/**
 * Ответ ручек оплат → доменные типы. Бэк отдаёт в nullable-полях строки и
 * числа, а orval описал их как `{ [key: string]: unknown } | null`; здесь
 * значение проверяется по факту, без каста. Чужая форма превращается в null.
 */

/** Строка или число → текст; пустая строка и всё прочее → null. */
export const asText = (value: unknown): string | null => {
    if (typeof value === 'string') return value.trim() ? value : null;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    return null;
};

/** Число или числовая строка (Decimal из базы) → число; прочее → null. */
export const asNumber = (value: unknown): number | null => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
};

export const toOnecPaymentRef = (raw: OnecPaymentRefRaw): OnecPaymentRef => ({
    ...raw,
    sum: asNumber(raw.sum),
    date: asText(raw.date),
});

export const toOnecInvoiceCandidate = (raw: OnecInvoiceCandidateRaw): OnecInvoiceCandidate => ({
    ...raw,
    paidSum: asNumber(raw.paidSum),
    complectTitle: asText(raw.complectTitle),
    supplyTitle: asText(raw.supplyTitle),
    clientInn: asText(raw.clientInn),
});

/**
 * Поле `invoice` (первый счёт «для совместимости») в домен не входит: все
 * счета с суммами лежат в `allocations`.
 */
export const toOnecPayment = (raw: OnecPaymentRaw): OnecPayment => ({
    operationId: raw.operationId,
    paymentId: raw.paymentId,
    status: raw.status,
    state: raw.state,
    sum: raw.sum,
    allocations: raw.allocations,
    matchType: raw.matchType ?? null,
    error: asText(raw.error),
    receivedAt: asText(raw.receivedAt),
    processedAt: asText(raw.processedAt),
    number: asText(raw.number),
    paymentDate: asText(raw.paymentDate),
    inn: asText(raw.inn),
    orgInn: asText(raw.orgInn),
    purpose: asText(raw.purpose),
    refs: raw.refs.map(toOnecPaymentRef),
    candidates: raw.candidates.map(toOnecInvoiceCandidate),
});

export const toOnecPaymentPage = (raw: OnecPaymentPageRaw): OnecPaymentPage => ({
    ...raw,
    items: raw.items.map(toOnecPayment),
});
