import { ONEC_INVOICES_PAGE_SIZE, ONEC_INVOICES_TEXT } from '../consts/onec-invoices.consts';
import type { OnecInvoice, OnecInvoiceDeal, OnecInvoicesFilter, OnecInvoicesQuery } from '../model';
import { formatDay, formatRub } from './format.util';
import { clientTypeLabel, ONEC_INVOICE_SET_KIND_LABELS } from './onec-invoice-labels';

/** Обрезанная строка или undefined, чтобы пустое поле не уходило в запрос. */
const filled = (value: string | undefined): string | undefined => value?.trim() || undefined;

/** Номер сделки из поля ввода: целое больше нуля, иначе фильтра нет. */
export const parseDealId = (value: string | undefined): number | undefined => {
    const text = filled(value);
    if (!text || !/^\d+$/.test(text)) return undefined;
    const id = Number(text);
    return id > 0 ? id : undefined;
};

/** Фильтры формы → параметры ручки «по сделкам». Пустые значения отбрасываются. */
export const toInvoicesQuery = (
    portalId: number,
    filter: OnecInvoicesFilter,
    page: number,
): OnecInvoicesQuery => {
    const query: OnecInvoicesQuery = { portalId, page, pageSize: ONEC_INVOICES_PAGE_SIZE };
    const number = filled(filter.number);
    const inn = filled(filter.inn);
    const dealId = parseDealId(filter.dealId);
    if (filter.status) query.status = filter.status;
    if (number) query.number = number;
    if (inn) query.inn = inn;
    if (dealId) query.dealId = dealId;
    if (filter.clientType) query.clientType = filter.clientType;
    if (filter.from) query.from = filter.from;
    if (filter.to) query.to = filter.to;
    return query;
};

/** Задан ли хоть один фильтр — для кнопки сброса. */
export const hasInvoicesFilter = (filter: OnecInvoicesFilter): boolean =>
    Object.values(filter).some(value => typeof value === 'string' && value.trim() !== '');

/**
 * Счета сделки так, чтобы версии одного номера шли подряд: номера в порядке
 * первого появления (бэк отдаёт свежие первыми), внутри номера — новая
 * версия сверху.
 */
export const orderInvoiceVersions = (invoices: readonly OnecInvoice[]): OnecInvoice[] => {
    const groups = new Map<string, OnecInvoice[]>();
    for (const invoice of invoices) {
        const group = groups.get(invoice.number);
        if (group) group.push(invoice);
        else groups.set(invoice.number, [invoice]);
    }
    return [...groups.values()].flatMap(group =>
        [...group].sort((a, b) => b.version - a.version),
    );
};

/** «Общий набор № 1 · вариант 123»: вид набора, его номер и вариант, если есть. */
export const invoiceSetLabel = (invoice: OnecInvoice): string => {
    const kind = ONEC_INVOICE_SET_KIND_LABELS[invoice.setKind] ?? invoice.setKind;
    const head = invoice.setIndex != null ? `${kind} № ${invoice.setIndex + 1}` : kind;
    return invoice.variantSmartId != null
        ? `${head} · ${ONEC_INVOICES_TEXT.variant(invoice.variantSmartId)}`
        : head;
};

/** Шапка сделки: клиент, ИНН, тип клиента, поставщик — что известно. */
export const dealClientLine = (deal: OnecInvoiceDeal): string => {
    const parts = [
        deal.clientName || ONEC_INVOICES_TEXT.noClient,
        deal.clientInn ? `ИНН ${deal.clientInn}` : null,
        clientTypeLabel(deal.clientType),
        deal.providerName ? `поставщик: ${deal.providerName}` : null,
    ];
    return parts.filter((part): part is string => Boolean(part)).join(' · ');
};

/** Строка таблицы счетов: всё уже в виде текста для показа. */
export interface OnecInvoiceRowView {
    id: string;
    number: string;
    version: string;
    superseded: boolean;
    issuedAt: string;
    set: string;
    complect: string;
    supply: string;
    sum: string;
    status: OnecInvoice['status'];
    paidSum: string;
    paidAt: string;
    clientInn: string;
    provider: string;
    providerInn: string | null;
    fileUrl: string | null;
}

/** Пустая строка с бэка показывается так же, как отсутствующее значение. */
export const toInvoiceRowView = (invoice: OnecInvoice): OnecInvoiceRowView => ({
    id: invoice.id,
    number: invoice.number,
    version: `v${invoice.version}`,
    superseded: invoice.superseded,
    issuedAt: formatDay(invoice.issuedAt),
    set: invoiceSetLabel(invoice),
    complect: invoice.complectTitle || '—',
    supply: invoice.supplyTitle || '—',
    sum: formatRub(invoice.sum),
    status: invoice.status,
    paidSum: formatRub(invoice.paidSum),
    paidAt: formatDay(invoice.paidAt),
    clientInn: invoice.clientInn || '—',
    provider: invoice.providerName || '—',
    providerInn: invoice.providerInn || null,
    fileUrl: invoice.fileUrl || null,
});

/** Шапка карточки сделки. */
export interface OnecInvoiceDealView {
    dealId: number;
    title: string;
    clientLine: string;
    counts: string;
    sum: string;
    paidSum: string;
    lastIssuedAt: string;
    rows: OnecInvoiceRowView[];
}

export const toDealView = (deal: OnecInvoiceDeal): OnecInvoiceDealView => ({
    dealId: deal.dealId,
    title: ONEC_INVOICES_TEXT.deal(deal.dealId),
    clientLine: dealClientLine(deal),
    counts: `${deal.issuedCount} / ${deal.paidCount}`,
    sum: formatRub(deal.totalSum),
    paidSum: formatRub(deal.paidSum),
    lastIssuedAt: formatDay(deal.lastIssuedAt),
    rows: orderInvoiceVersions(deal.invoices).map(toInvoiceRowView),
});
