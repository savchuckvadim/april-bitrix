import type { DealInvoice, DealInvoicePayLink } from '../model';

/** Обновлённый счёт встаёт на место прежнего; в списке его нет — список прежний. */
export const replaceInvoice = (
    invoices: readonly DealInvoice[],
    updated: DealInvoice,
): DealInvoice[] => invoices.map(invoice => (invoice.id === updated.id ? updated : invoice));

/** Список без удалённого счёта. */
export const dropInvoice = (invoices: readonly DealInvoice[], id: string): DealInvoice[] =>
    invoices.filter(invoice => invoice.id !== id);

/** Ссылка на оплату встаёт в строку по id; остальные поля счёта (например, итог аннулирования) не трогаются. */
export const setInvoicePayLink = (
    invoices: readonly DealInvoice[],
    id: string,
    payLink: DealInvoicePayLink,
): DealInvoice[] =>
    invoices.map(invoice => (invoice.id === id ? { ...invoice, payLink } : invoice));
