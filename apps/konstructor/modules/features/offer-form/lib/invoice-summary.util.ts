/** `2026-12-05` → `05.12.2026`; пусто или не дата — null. */
const toRuDate = (value: string): string | null => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    return match ? `${match[3]}.${match[2]}.${match[1]}` : null;
};

export interface InvoiceSummaryInput {
    invoiceNumber: string;
    invoiceDate: string;
    /** Счёт разрешён без ИНН клиента */
    withoutInn?: boolean;
}

/**
 * Строка счёта в «Сборке», пока счёт просят: номер (или что его присвоит
 * нумератор) и срок оплаты (или что он не указан).
 */
export const invoiceSummaryLine = ({ invoiceNumber, invoiceDate, withoutInn }: InvoiceSummaryInput): string => {
    const number = invoiceNumber.trim() ? `№ ${invoiceNumber.trim()}` : 'номер присвоит нумератор';
    const date = toRuDate(invoiceDate);
    const parts = [number, date ? `оплатить до ${date}` : 'срок оплаты не указан'];
    if (withoutInn) parts.push('без проверки ИНН');
    return parts.join(' · ');
};
