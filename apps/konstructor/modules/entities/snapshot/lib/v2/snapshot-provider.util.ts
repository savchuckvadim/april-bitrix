import type { InvoiceNumberOwner, SnapshotProvider, SnapshotV2 } from '../../model/types';

const filled = (value: unknown): string | null =>
    typeof value === 'string' && value.trim() ? value.trim() : null;

/** Поля поставщика для записи слепка: пустые части не пишутся, нет поставщика — ничего. */
export const snapshotProviderFields = (
    provider: SnapshotProvider | null | undefined,
): Pick<SnapshotV2, 'providerId' | 'providerName'> => {
    const id = filled(provider?.id);
    const name = filled(provider?.name);
    return {
        ...(id ? { providerId: id } : {}),
        ...(name ? { providerName: name } : {}),
    };
};

/** Выбранный поставщик → поставщик для записи слепка; не выбран — null. */
export const toSnapshotProvider = (
    provider: { id: string; name: string } | null | undefined,
): SnapshotProvider | null => (provider ? { id: provider.id, name: provider.name } : null);

/** Поставщик из записи слепка; запись до 23.12.2026 или с битыми полями — null. */
export const readSnapshotProvider = (
    snapshot: Pick<SnapshotV2, 'providerId' | 'providerName'>,
): SnapshotProvider | null => {
    const id = filled(snapshot.providerId);
    const name = filled(snapshot.providerName);
    return id || name ? { id, name } : null;
};

/** Одна и та же пара «номер счёта — поставщик». */
export const isSameInvoiceNumberOwner = (a: InvoiceNumberOwner | null, b: InvoiceNumberOwner | null): boolean =>
    a?.number === b?.number && a?.providerId === b?.providerId;

/** Владелец номера счёта для записи слепка: пустой номер или поставщик — не пишем. */
export const invoiceNumberOwnerFields = (
    owner: InvoiceNumberOwner | null | undefined,
): Pick<SnapshotV2, 'invoiceNumberOwner'> => {
    const number = filled(owner?.number);
    const providerId = filled(owner?.providerId);
    return number && providerId ? { invoiceNumberOwner: { number, providerId } } : {};
};

/** Владелец номера счёта из записи слепка; нет или битый — null. */
export const readInvoiceNumberOwner = (snapshot: Pick<SnapshotV2, 'invoiceNumberOwner'>): InvoiceNumberOwner | null => {
    const number = filled(snapshot.invoiceNumberOwner?.number);
    const providerId = filled(snapshot.invoiceNumberOwner?.providerId);
    return number && providerId ? { number, providerId } : null;
};

/**
 * Запись слепка с другим поставщиком и парой «номер счёта — поставщик», остальное
 * как было. null вместо значения — в записи остаётся прежнее. Менять нечего — null.
 */
export const withDealProvider = (
    recorded: SnapshotV2,
    provider: SnapshotProvider | null,
    owner: InvoiceNumberOwner | null,
): SnapshotV2 | null => {
    const isProviderSame = !provider || provider.id === readSnapshotProvider(recorded)?.id;
    const isOwnerSame = !owner || isSameInvoiceNumberOwner(readInvoiceNumberOwner(recorded), owner);
    if (isProviderSame && isOwnerSame) return null;
    return { ...recorded, ...snapshotProviderFields(provider), ...invoiceNumberOwnerFields(owner) };
};
