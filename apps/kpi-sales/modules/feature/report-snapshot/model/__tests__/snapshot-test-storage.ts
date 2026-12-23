import type { SwrCacheEntry, SwrCacheKey } from '@workspace/api/swr-cache';

/**
 * Хранилище браузера для тестов снимков: записи по ключу swr-cache,
 * со временем записи. Подставляется вместо readSwrCache/writeSwrCache.
 */
export interface TestSnapshotStorage {
    entries: Map<string, { value: unknown; savedAt: number }>;
    read: (key: SwrCacheKey) => Promise<SwrCacheEntry<unknown> | null>;
    write: (key: SwrCacheKey, value: unknown) => Promise<boolean>;
    seed: (key: SwrCacheKey, value: unknown, savedAt: number) => void;
}

export const storageKeyOf = (key: SwrCacheKey): string =>
    `${key.name}@${key.domain}@v${key.version}`;

export const createTestSnapshotStorage = (): TestSnapshotStorage => {
    const entries = new Map<string, { value: unknown; savedAt: number }>();
    return {
        entries,
        read: async key => {
            const entry = entries.get(storageKeyOf(key));
            if (!entry) return null;
            return {
                value: entry.value,
                savedAt: entry.savedAt,
                ageMs: Date.now() - entry.savedAt,
                isStale: false,
            };
        },
        write: async (key, value) => {
            entries.set(storageKeyOf(key), { value, savedAt: Date.now() });
            return true;
        },
        seed: (key, value, savedAt) => {
            entries.set(storageKeyOf(key), { value, savedAt });
        },
    };
};
