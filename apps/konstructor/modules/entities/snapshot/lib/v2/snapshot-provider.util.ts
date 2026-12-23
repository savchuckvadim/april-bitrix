import type { SnapshotProvider, SnapshotV2 } from '../../model/types';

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
