//

//config
export { setConfig, getConfig } from './lib/config';

// api
export { backAPI, EBACK_ENDPOINT, EResultCode } from './services/back-api';
export type { IBackResponse } from './services/back-api';

//loacal storage
export {
    saveToLocalStorage,
    getFromLocalStorage,
    clearFromLocalStorage,
    getStorageKey,
    clearOldStorageKeys,
    removeOldPortalCache,
} from './services/local-encrypt';
// кэш «отдай старое, обнови в фоне» (IndexedDB → localStorage → сквозной режим)
export {
    swrCache,
    readSwrCache,
    writeSwrCache,
    expireSwrCache,
    removeSwrCache,
    resolveSwrCache,
    cleanupSwrCache,
    resetSwrCacheRuntime,
    getSwrStorageKind,
    buildSwrCacheKey,
    swrCacheKeyToString,
    parseSwrCacheKeyString,
    SwrTimeoutError,
    SWR_CACHE_KEY_PREFIX,
    SWR_DAY_MS,
    SWR_DEFAULT_STALE_AFTER_MS,
    SWR_DEFAULT_MAX_AGE_MS,
    SWR_DEFAULT_TIMEOUT_MS,
} from './services/swr-cache';
export type {
    SwrCacheEntry,
    SwrCacheKey,
    SwrFetchContext,
    SwrFetcher,
    SwrReadOptions,
    SwrResolveOptions,
    SwrResolveResult,
    SwrRevalidateOutcome,
    SwrStorageKind,
    SwrValueSource,
    SwrWriteOptions,
} from './services/swr-cache';

// общий KV-слой браузера: IndexedDB → localStorage → сквозной режим;
// на нём и swr-cache, и outbox event-sales (изоляция — префиксами ключей)
export {
    getKvStorage,
    getKvStorageKind,
    resetKvStorage,
} from './services/kv-storage';
export type { KvStorage, KvStorageKind } from './services/kv-storage';

export {
    getLocalStorageJson,
    setLocalStorageJson,
    removeLocalStorageKey,
    getLocalStorageString,
    setLocalStorageString,
} from './services/local-storage-sync';

export { localAPI as local } from './services/local';

//type
export { API_METHOD } from './type/type';
