import {
    invoiceSetLabel,
    invoiceStatusView,
    invoiceVersionLabel,
    payLinkRowView,
    formatInvoiceDate,
    type DealInvoice,
    type InvoiceStatusView,
    type PayLinkRowView,
} from '@/modules/entities/deal-invoice';
import type { Provider } from '@/modules/entities/provider';
import { formatRub } from '@/modules/shared/lib/money';
import { safeWebUrl } from '@/modules/shared/lib/safe-url.util';
import type { InvoiceGroup } from './group-invoices.util';
import { invoiceProviderName, invoiceTaxLabel, type InvoiceTaxLabel } from './invoice-provider.util';
import type { InvoiceFreshness } from '@/modules/entities/deal-invoice/lib/is-invoice-current.util';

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
    /** На какого поставщика выставлен счёт; не указан — null. */
    providerName: string | null;
    /** «с налогом» или «без налога»; поставщика нет в списке портала — null. */
    taxLabel: InvoiceTaxLabel | null;
    sumText: string;
    status: InvoiceStatusView;
    freshness: InvoiceFreshness;
    fileUrl: string | null;
    /** Кнопка и пометка ссылки на оплату. */
    payLink: PayLinkRowView;
}

/** Группа счетов вместе со строками в готовом для показа виде. */
export interface InvoiceGroupModel extends Omit<InvoiceGroup, 'invoices'> {
    rows: InvoiceRowModel[];
}

export interface InvoiceRowModelInput {
    invoice: DealInvoice;
    versionCounts: ReadonlyMap<string, number>;
    freshness: InvoiceFreshness;
    /** Поставщики портала: по ним решается пометка налога. */
    providers: readonly Provider[];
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
export const safeInvoiceFileUrl = (url: string | null | undefined): string | null => safeWebUrl(url);

export const toInvoiceRowModel = ({
    invoice,
    versionCounts,
    freshness,
    providers,
}: InvoiceRowModelInput): InvoiceRowModel => ({
    invoice,
    number: invoice.number,
    versionLabel: invoiceVersionLabel(invoice, versionCounts),
    isSuperseded: invoice.superseded,
    issuedText: formatInvoiceDate(invoice.issuedAt),
    setLabel: invoiceSetLabel(invoice),
    complectText: invoiceComplectText(invoice),
    providerName: invoiceProviderName(invoice),
    taxLabel: invoiceTaxLabel(invoice, providers),
    sumText: formatRub(invoice.sum),
    status: invoiceStatusView(invoice),
    freshness,
    fileUrl: safeInvoiceFileUrl(invoice.fileUrl),
    payLink: payLinkRowView(invoice),
});
