import { formatRub } from '@/modules/shared/lib/money';
import type { DealInvoice, DealInvoiceStatus } from '../model';
import { formatInvoiceDate } from './invoice-date.util';

/** Тон бейджа статуса: цвет из реестра тонов дизайн-системы. */
export type InvoiceStatusTone = 'info' | 'warning' | 'success' | 'muted';

export interface InvoiceStatusView {
    status: DealInvoiceStatus;
    label: string;
    tone: InvoiceStatusTone;
    /** Пояснение под бейджем: «X из Y» при частичной оплате, дата при полной; иначе пусто. */
    detail: string;
}

const LABELS: Record<DealInvoiceStatus, string> = {
    issued: 'Ожидает оплаты',
    partial: 'Оплачен частично',
    paid: 'Оплачен',
    cancelled: 'Аннулирован',
};

const TONES: Record<DealInvoiceStatus, InvoiceStatusTone> = {
    issued: 'info',
    partial: 'warning',
    paid: 'success',
    cancelled: 'muted',
};

/** Подпись статуса счёта и пояснение к ней. */
export const invoiceStatusView = (
    invoice: Pick<DealInvoice, 'status' | 'sum' | 'paidSum' | 'paidAt'>,
): InvoiceStatusView => {
    const { status } = invoice;
    let detail = '';
    if (status === 'partial') {
        detail = `${formatRub(invoice.paidSum ?? 0)} из ${formatRub(invoice.sum)}`;
    } else if (status === 'paid') {
        detail = formatInvoiceDate(invoice.paidAt);
    }
    return { status, label: LABELS[status], tone: TONES[status], detail };
};
