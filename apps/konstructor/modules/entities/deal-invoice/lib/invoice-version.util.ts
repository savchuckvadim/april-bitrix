import type { DealInvoice } from '../model';

type VersionedInvoice = Pick<DealInvoice, 'number' | 'providerInn'>;

/**
 * Ключ номера в журнале: реквизит поставщика и номер. Одинаковый номер у двух
 * поставщиков это два разных счёта, версии считаются внутри ключа.
 */
export const invoiceNumberKey = (invoice: VersionedInvoice): string =>
    `${invoice.providerInn ?? ''}|${invoice.number}`;

/** Сколько версий у каждого номера счёта в списке. */
export const countVersionsByNumber = (
    invoices: readonly VersionedInvoice[],
): Map<string, number> => {
    const counts = new Map<string, number>();
    for (const invoice of invoices) {
        const key = invoiceNumberKey(invoice);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
};

/**
 * Метка версии «v2»: только когда под номером их несколько. Единственная
 * версия номера метки не получает.
 */
export const invoiceVersionLabel = (
    invoice: VersionedInvoice & Pick<DealInvoice, 'version'>,
    counts: ReadonlyMap<string, number>,
): string | null =>
    (counts.get(invoiceNumberKey(invoice)) ?? 0) > 1 ? `v${invoice.version}` : null;

/** У номера удалённого счёта в списке остались другие версии: бэк мог снять «заменён» с предыдущей. */
export const hasSiblingVersions = (
    invoices: readonly (VersionedInvoice & Pick<DealInvoice, 'id'>)[],
    removed: VersionedInvoice & Pick<DealInvoice, 'id'>,
): boolean =>
    invoices.some(
        invoice => invoice.id !== removed.id && invoiceNumberKey(invoice) === invoiceNumberKey(removed),
    );
