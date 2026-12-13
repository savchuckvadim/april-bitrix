import type { SelectFieldOption } from '@workspace/april-ui/fields';
import type { StatusTone } from '@workspace/april-ui/tones';
import {
    CLIENT_TYPE_CODES,
    CLIENT_TYPE_LABELS,
} from '@/modules/entities/konstructor/lib/consts';
import { ONEC_INVOICES_ANY, ONEC_INVOICES_TEXT } from '../consts/onec-invoices.consts';
import {
    ONEC_INVOICE_STATUS,
    type OnecInvoiceSetKind,
    type OnecInvoiceStatus,
} from '../model';

/** Подпись и тон статуса счёта. */
export interface OnecInvoiceStatusView {
    label: string;
    tone: StatusTone;
}

/** Статусы счёта журнала: подписи и цвета бейджа. */
export const ONEC_INVOICE_STATUS_VIEW: Record<OnecInvoiceStatus, OnecInvoiceStatusView> = {
    issued: { label: 'Не оплачен', tone: 'info' },
    partial: { label: 'Оплачен частично', tone: 'warning' },
    paid: { label: 'Оплачен', tone: 'success' },
    cancelled: { label: 'Отменён', tone: 'muted' },
};

/** Виды набора, по которому выставлен счёт. */
export const ONEC_INVOICE_SET_KIND_LABELS: Record<OnecInvoiceSetKind, string> = {
    general: 'Общий набор',
    alternative: 'Набор для сравнения',
};

/** Варианты фильтра статуса: «любой» первым, дальше по ходу оплаты. */
export const ONEC_INVOICE_STATUS_OPTIONS: readonly SelectFieldOption<
    OnecInvoiceStatus | typeof ONEC_INVOICES_ANY
>[] = [
    { value: ONEC_INVOICES_ANY, label: ONEC_INVOICES_TEXT.anyStatus },
    ...Object.values(ONEC_INVOICE_STATUS).map(status => ({
        value: status,
        label: ONEC_INVOICE_STATUS_VIEW[status].label,
    })),
];

/** Варианты фильтра типа клиента: подписи общие для конструктора. */
export const ONEC_CLIENT_TYPE_OPTIONS: readonly SelectFieldOption<string>[] = [
    { value: ONEC_INVOICES_ANY, label: ONEC_INVOICES_TEXT.anyClientType },
    ...CLIENT_TYPE_CODES.map(code => ({ value: code, label: CLIENT_TYPE_LABELS[code] })),
];

/** Подпись типа клиента; незнакомый код показывается как есть. */
export const clientTypeLabel = (code: string | null | undefined): string | null => {
    if (!code) return null;
    return (CLIENT_TYPE_LABELS as Record<string, string>)[code] ?? code;
};
