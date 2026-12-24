import type { InvoiceNumberOwner } from '../../snapshot/model/types';
import type { OfferInvoiceForm } from '../model/types';

/**
 * Номер годится поставщику: чей он, неизвестно (старые сделки, номер годится
 * любому), поставщик не выбран или номер взят у его же нумератора.
 */
export const isNumberOfProvider = (ownerId: string | null, providerId: string | null): boolean =>
    !ownerId || !providerId || ownerId === providerId;

/** Номер для поставщика: номер другого поставщика не подставляется (пусто). */
export const numberForProvider = (number: string, ownerId: string | null, providerId: string | null): string =>
    isNumberOfProvider(ownerId, providerId) ? number : '';

/** Счёт экрана КП для поставщика: номер другого поставщика скрыт, остальное как есть. */
export const invoiceForProvider = (
    invoice: OfferInvoiceForm,
    ownerId: string | null,
    providerId: string | null,
): OfferInvoiceForm => {
    const invoiceNumber = numberForProvider(invoice.invoiceNumber, ownerId, providerId);
    return invoiceNumber === invoice.invoiceNumber ? invoice : { ...invoice, invoiceNumber };
};

/**
 * Чей номер счёта в сделке. Пары «номер — поставщик» помнят слепок и копия в
 * браузере: номер тот же — поставщик первой подошедшей пары. Номер в сделке
 * другой — его взяли после записи слепка, при поставщике, с которым слепок
 * записан (сменили поставщика — в записи он тоже сменился, persistDealProvider).
 * Номера нет или слепок ничего не помнит (старые записи) — null: номер годится
 * любому, как раньше.
 */
export const dealInvoiceNumberOwner = (
    dealNumber: string,
    owners: ReadonlyArray<InvoiceNumberOwner | null>,
    snapshotProviderId: string | null,
): string | null => {
    const number = dealNumber.trim();
    if (!number) return null;
    return owners.find(owner => owner?.number === number)?.providerId ?? snapshotProviderId;
};
