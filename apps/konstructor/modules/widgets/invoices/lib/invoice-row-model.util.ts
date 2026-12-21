import {
    invoiceSetLabel,
    invoiceStatusView,
    invoiceVersionLabel,
    formatInvoiceDate,
    type DealInvoice,
    type InvoiceStatusView,
} from '@/modules/entities/deal-invoice';
import { formatRub } from '@/modules/shared/lib/money';
import type { InvoiceGroup } from './group-invoices.util';
import type { InvoiceFreshness } from './is-invoice-current.util';

/** Всё, что строка счёта показывает, в готовом виде. */
export interface InvoiceRowModel {
    invoice: DealInvoice;
    number: string;
    /** «v2», когда под номером несколько версий. */
    versionLabel: string | null;
    /** У номера есть версия новее: строка приглушена и помечена «Заменён». */
    isSuperseded: boolean;
    issuedText: string;
    /** «Основной» или «Для сравнения N». */
    setLabel: string;
    /** Комплект и поставка одной строкой. */
    complectText: string;
    sumText: string;
    status: InvoiceStatusView;
    freshness: InvoiceFreshness;
    fileUrl: string | null;
}

/** Группа счетов вместе со строками в готовом для показа виде. */
export interface InvoiceGroupModel extends Omit<InvoiceGroup, 'invoices'> {
    rows: InvoiceRowModel[];
}

export interface InvoiceRowModelInput {
    invoice: DealInvoice;
    versionCounts: ReadonlyMap<string, number>;
    freshness: InvoiceFreshness;
}

/** Комплект и поставка через « · »; пустые части отбрасываются. */
export const invoiceComplectText = (
    invoice: Pick<DealInvoice, 'complectTitle' | 'supplyTitle'>,
): string =>
    [invoice.complectTitle, invoice.supplyTitle]
        .map(part => part?.trim() ?? '')
        .filter(Boolean)
        .join(' · ');

/** Ссылка на файл счёта открывается только по http и https: другие схемы (javascript:, data:) отбрасываются. */
export const safeInvoiceFileUrl = (url: string | null | undefined): string | null => {
    const trimmed = url?.trim();
    if (!trimmed) return null;
    try {
        const { protocol } = new URL(trimmed);
        return protocol === 'http:' || protocol === 'https:' ? trimmed : null;
    } catch {
        return null;
    }
};

export const toInvoiceRowModel = ({
    invoice,
    versionCounts,
    freshness,
}: InvoiceRowModelInput): InvoiceRowModel => ({
    invoice,
    number: invoice.number,
    versionLabel: invoiceVersionLabel(invoice, versionCounts),
    isSuperseded: invoice.superseded,
    issuedText: formatInvoiceDate(invoice.issuedAt),
    setLabel: invoiceSetLabel(invoice),
    complectText: invoiceComplectText(invoice),
    sumText: formatRub(invoice.sum),
    status: invoiceStatusView(invoice),
    freshness,
    fileUrl: safeInvoiceFileUrl(invoice.fileUrl),
});
