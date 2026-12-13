import type {
    OnecInvoice,
    OnecInvoiceDeal,
    OnecInvoiceDealPage,
    OnecInvoiceDealPageRaw,
    OnecInvoiceDealRaw,
    OnecInvoiceRaw,
} from '../model';

/**
 * Ответ журнала → доменные типы. Бэк отдаёт в nullable-полях строки и числа,
 * а orval описал их как `{ [key: string]: unknown } | null`; здесь значение
 * проверяется по факту, без каста. Чужая форма превращается в null.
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

export const toOnecInvoice = (raw: OnecInvoiceRaw): OnecInvoice => ({
    ...raw,
    variantSmartId: asNumber(raw.variantSmartId),
    providerName: asText(raw.providerName),
    providerInn: asText(raw.providerInn),
    clientInn: asText(raw.clientInn),
    clientName: asText(raw.clientName),
    clientType: asText(raw.clientType),
    setIndex: asNumber(raw.setIndex),
    complectTitle: asText(raw.complectTitle),
    contractType: asText(raw.contractType),
    supplyTitle: asText(raw.supplyTitle),
    fileUrl: asText(raw.fileUrl),
    paidAt: asText(raw.paidAt),
    paidSum: asNumber(raw.paidSum),
});

export const toOnecInvoiceDeal = (raw: OnecInvoiceDealRaw): OnecInvoiceDeal => ({
    ...raw,
    clientName: asText(raw.clientName),
    clientInn: asText(raw.clientInn),
    clientType: asText(raw.clientType),
    providerName: asText(raw.providerName),
    invoices: raw.invoices.map(toOnecInvoice),
});

export const toOnecInvoiceDealPage = (raw: OnecInvoiceDealPageRaw): OnecInvoiceDealPage => ({
    ...raw,
    items: raw.items.map(toOnecInvoiceDeal),
});
