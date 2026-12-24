import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';

/** Сервер: список поставщиков и центральный кэш настроек (app-cache). */
const api = vi.hoisted(() => ({ list: vi.fn(), entry: vi.fn(), set: vi.fn() }));
vi.mock('@workspace/nest-konstructor-api', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/nest-konstructor-api')>()),
    getPortalKonstructor: () => ({ providerGetProviderByDomain: api.list }),
    getAppCache: () => ({ appCacheEntry: api.entry, appCacheSet: api.set }),
}));
// список поставщиков — сразу с сервера, без кэша браузера
vi.mock('@workspace/api', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/api')>()),
    resolveSwrCache: async ({ fetcher }: { fetcher: () => Promise<unknown> }) => ({ value: await fetcher() }),
}));

import { appActions, appReducer, type InitApp } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import type { Provider } from '../dto';
import { documentProviderReducer } from '../DocumentProviderSlice';
import { initProviders, setCurrentProvider } from '../DocumentProviderThunk';

const DOMAIN = 'gsirk.bitrix24.ru';
const USER = 5;
const STORAGE_KEY = `konstructor:document-provider:${DOMAIN}:${USER}`;

const provider = (id: string, name: string): Provider =>
    ({ id, name, rqId: id, domain: DOMAIN, withTax: false }) as Provider;
const PROVIDERS = [provider('1', 'Гарант-Специалист'), provider('2', 'Гарант-Сервис Иркутск'), provider('3', 'Гарант-Юг')];

/** localStorage в памяти: в node его нет. */
const memoryStorage = () => {
    const data = new Map<string, string>();
    return {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
        clear: () => data.clear(),
    };
};

const makeStore = () => {
    const store = configureStore({ reducer: { app: appReducer, documentProvider: documentProviderReducer } });
    store.dispatch(
        appActions.setAppData({ domain: DOMAIN, dealId: null, user: { ID: String(USER) }, deal: null, company: null } as unknown as InitApp),
    );
    return store as unknown as AppStore;
};

/** Копия выбора в браузере, как её пишет конструктор. */
const stored = (providerId: string, savedAt = 1) => JSON.stringify({ providerId, savedAt });
const storedId = (raw: string | null) => (raw ? (JSON.parse(raw) as { providerId: string }).providerId : null);

const unauthorized = () => Object.assign(new Error('Request failed with status code 401'), { status: 401 });

let storage: ReturnType<typeof memoryStorage>;

beforeEach(() => {
    storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    api.list.mockReset().mockResolvedValue(PROVIDERS);
    api.entry.mockReset();
    api.set.mockReset().mockResolvedValue(undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('выбор пользователя при входе: сервер, запасная — копия в браузере', () => {
    it('сервер свежее копии — его выбор, копия в браузере обновлена', async () => {
        api.entry.mockResolvedValue({ data: { providerId: '2', savedAt: 200 } });
        storage.setItem(STORAGE_KEY, stored('3', 100));
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('2');
        expect(storedId(storage.getItem(STORAGE_KEY))).toBe('2');
    });

    it('копия свежее сервера — выбор из копии, сервер её не перетирает', async () => {
        api.entry.mockResolvedValue({ data: { providerId: '2', savedAt: 100 } });
        storage.setItem(STORAGE_KEY, stored('3', 200));
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('3');
        expect(storedId(storage.getItem(STORAGE_KEY))).toBe('3');
    });

    it('запись сервера без времени (до 23.12) старше копии со временем', async () => {
        api.entry.mockResolvedValue({ data: { providerId: '2' } });
        storage.setItem(STORAGE_KEY, stored('3', 1));
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('3');
    });

    it('app-cache ответил 401 (сессия портала не открылась) — выбор из копии в браузере', async () => {
        api.entry.mockRejectedValue(unauthorized());
        storage.setItem(STORAGE_KEY, stored('3'));
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('3');
    });

    it('на сервере настройки нет, копия есть — выбор из копии', async () => {
        api.entry.mockResolvedValue({ data: null });
        storage.setItem(STORAGE_KEY, stored('2'));
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('2');
    });

    it('ни сервера, ни копии — первый в списке', async () => {
        api.entry.mockRejectedValue(unauthorized());
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('1');
    });

    it('копия другого портала или пользователя не подхватывается', async () => {
        api.entry.mockRejectedValue(unauthorized());
        storage.setItem(`konstructor:document-provider:other.bitrix24.ru:${USER}`, stored('3'));
        storage.setItem(`konstructor:document-provider:${DOMAIN}:7`, stored('3'));
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('1');
    });

    it('хранилище браузера недоступно — выбор с сервера, вход не падает', async () => {
        vi.stubGlobal('localStorage', {
            getItem: () => {
                throw new Error('SecurityError');
            },
            setItem: () => {
                throw new Error('SecurityError');
            },
        });
        api.entry.mockResolvedValue({ data: { providerId: '3' } });
        const store = makeStore();

        await store.dispatch(initProviders(DOMAIN, USER));

        expect(store.getState().documentProvider.current?.id).toBe('3');
    });
});

describe('выбор менеджера запоминается и на сервере, и в браузере', () => {
    it('пишет app-cache и копию в браузере', async () => {
        api.entry.mockResolvedValue({ data: null });
        const store = makeStore();
        await store.dispatch(initProviders(DOMAIN, USER));

        await store.dispatch(setCurrentProvider('3'));

        expect(api.set).toHaveBeenCalledWith(
            expect.objectContaining({ app: 'konstructor', domain: DOMAIN, bxUserId: USER, data: { providerId: '3', savedAt: expect.any(Number) } }),
        );
        expect(storedId(storage.getItem(STORAGE_KEY))).toBe('3');
    });

    it('сервер отказал в записи — копия в браузере осталась и подхватывается при следующем входе', async () => {
        api.entry.mockRejectedValue(unauthorized());
        api.set.mockRejectedValue(unauthorized());
        const store = makeStore();
        await store.dispatch(initProviders(DOMAIN, USER));

        await store.dispatch(setCurrentProvider('2'));
        expect(storedId(storage.getItem(STORAGE_KEY))).toBe('2');

        const next = makeStore();
        await next.dispatch(initProviders(DOMAIN, USER));
        expect(next.getState().documentProvider.current?.id).toBe('2');
    });

    it('быстрая смена: на сервер уходит последний выбор, промежуточный пропущен', async () => {
        api.entry.mockResolvedValue({ data: null });
        let finishFirst: () => void = () => undefined;
        const store = makeStore();
        await store.dispatch(initProviders(DOMAIN, USER));
        api.set.mockImplementationOnce(() => new Promise<void>(resolve => (finishFirst = resolve)));

        const first = store.dispatch(setCurrentProvider('2'));
        await new Promise(resolve => setTimeout(resolve, 0));
        const second = store.dispatch(setCurrentProvider('3'));
        const third = store.dispatch(setCurrentProvider('1'));
        finishFirst();
        await Promise.all([first, second, third]);

        expect(api.set.mock.calls.map(([request]) => (request as { data: { providerId: string } }).data.providerId)).toEqual([
            '2',
            '1',
        ]);
        expect(storedId(storage.getItem(STORAGE_KEY))).toBe('1');
    });
});
