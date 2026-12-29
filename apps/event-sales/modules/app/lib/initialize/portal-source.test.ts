import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { resetSwrCacheRuntime, setConfig, swrCache } from '@workspace/api';
import {
    configurePortalSource,
    expirePortalCache,
    getPortalCacheKey,
    portalAPI,
    portalReducer,
    resetPortalCacheRuntime,
} from '@workspace/pbx';
import type { Portal } from '@workspace/pbx';
import {
    mountFakeWindow,
    unmountFakeWindow,
} from '../cache/browser-storage.fake';
import { EVENT_SALES_PORTAL_PARTS } from '../api/portal-parts';

/**
 * Слепок портала «Звонки» берут со своего бэка: `api-provider` задаёт
 * источник, пакет pbx в Laravel больше не ходит. Правила кэша при этом
 * прежние (они проверены в portal-fetch.test.ts).
 */

const getPartsMock = vi.hoisted(() => vi.fn());
vi.mock('@workspace/nest-event-sales-api', async importOriginal => ({
    ...(await importOriginal<
        typeof import('@workspace/nest-event-sales-api')
    >()),
    getFrontPortal: () => ({ frontPortalGetPortalParts: getPartsMock }),
}));

const DOMAIN = 'gsr.bitrix24.ru';

const makePortal = (title: string): Portal =>
    ({
        company: { bitrixfields: [{ code: 'op_inn', title }] },
    }) as unknown as Portal;

const OLD_PORTAL = makePortal('вчерашний');
const NEW_PORTAL = makePortal('свежий');

const fetchMock = vi.fn();

const makeStore = () =>
    configureStore({
        reducer: {
            portal: portalReducer,
            [portalAPI.reducerPath]: portalAPI.reducer,
        },
        middleware: getDefault =>
            getDefault({ serializableCheck: false }).concat(
                portalAPI.middleware,
            ),
    });

const fetchPortal = async () => {
    const store = makeStore();
    const result = await store.dispatch(
        portalAPI.endpoints.fetchPortal.initiate({ domain: DOMAIN }),
    );
    // фоновое обновление успевает доехать
    for (let i = 0; i < 4; i += 1) {
        await new Promise(resolve => setTimeout(resolve, 0));
    }
    return { result, portal: store.getState().portal.portal };
};

beforeEach(async () => {
    getPartsMock.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mountFakeWindow();
    resetSwrCacheRuntime();
    resetPortalCacheRuntime();
    setConfig({ appId: 'event-sales' });

    const { PortalHelper } = await import('../api/portal-helper');
    const helper = new PortalHelper();
    configurePortalSource(domain => helper.fetch(domain));
});

afterEach(() => {
    configurePortalSource(null);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    unmountFakeWindow();
    resetSwrCacheRuntime();
    resetPortalCacheRuntime();
});

describe('слепок портала со своего бэка', () => {
    it('берётся у бэка «Звонков» по частям, запроса в Laravel нет', async () => {
        getPartsMock.mockResolvedValue(NEW_PORTAL);

        const { portal } = await fetchPortal();

        expect(getPartsMock).toHaveBeenCalledWith({
            domain: DOMAIN,
            parts: EVENT_SALES_PORTAL_PARTS,
        });
        expect(fetchMock).not.toHaveBeenCalled();
        expect(portal).toEqual(NEW_PORTAL);
        expect(
            (await swrCache.read<Portal>(getPortalCacheKey(DOMAIN)))?.value,
        ).toEqual(NEW_PORTAL);
    });

    it('бэк недоступен — остаётся сохранённый слепок', async () => {
        await swrCache.write<Portal>(getPortalCacheKey(DOMAIN), OLD_PORTAL);
        await expirePortalCache(DOMAIN);
        getPartsMock.mockRejectedValue(new Error('Network Error'));

        const { result, portal } = await fetchPortal();

        expect('error' in result).toBe(false);
        expect(portal).toEqual(OLD_PORTAL);
    });

    it('страница-заглушка вместо частей не затирает сохранённый слепок', async () => {
        await swrCache.write<Portal>(getPortalCacheKey(DOMAIN), OLD_PORTAL);
        await expirePortalCache(DOMAIN);
        getPartsMock.mockResolvedValue({ id: 1 });

        const { portal } = await fetchPortal();

        expect(portal).toEqual(OLD_PORTAL);
        expect(
            (await swrCache.read<Portal>(getPortalCacheKey(DOMAIN)))?.value,
        ).toEqual(OLD_PORTAL);
    });

    it('пустой ответ — ошибка, сохранённый слепок не затирается', async () => {
        await swrCache.write<Portal>(getPortalCacheKey(DOMAIN), OLD_PORTAL);
        await expirePortalCache(DOMAIN);
        getPartsMock.mockResolvedValue(null);

        const { portal } = await fetchPortal();

        expect(portal).toEqual(OLD_PORTAL);
        expect(
            (await swrCache.read<Portal>(getPortalCacheKey(DOMAIN)))?.value,
        ).toEqual(OLD_PORTAL);
    });

    it('слепка ещё нет и бэк недоступен — честная ошибка', async () => {
        getPartsMock.mockRejectedValue(new Error('Network Error'));

        const { result, portal } = await fetchPortal();

        expect('error' in result).toBe(true);
        expect(portal).toBeNull();
    });
});
