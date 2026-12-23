import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { SwrCacheKey } from '@workspace/api/swr-cache';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import reportReducer from '@/modules/entities/report/model/report-slice';
import departmentReducer from '@/modules/entities/department/model/department-slice';
import callingStatisticsReducer from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import {
    digestActions,
    digestReducer,
} from '@/modules/entities/digest/model/digest-slice';
import type { DigestReport } from '@/modules/entities/digest/model';
import { REPORT_SNAPSHOT_MAX_AGE_MS } from '../../consts/report-snapshot.consts';
import { buildSnapshotStorageKey } from '../../lib/snapshot-identity.util';
import { startReportSnapshotListeners } from '../listeners';
import { reportSnapshotReducer } from '../report-snapshot-slice';
import { resetSnapshotMemory } from '../snapshot-memory';
import {
    createTestSnapshotStorage,
    storageKeyOf,
    type TestSnapshotStorage,
} from './snapshot-test-storage';

/*
 * Снимок дайджеста: день показывается из браузера, пока он считается;
 * статус расчёта при этом не меняется (опрос и «обновляем…» идут дальше).
 */

const { swr } = vi.hoisted(() => ({ swr: { read: vi.fn(), write: vi.fn() } }));

vi.mock('@workspace/api/swr-cache', () => ({
    readSwrCache: (key: unknown, options: unknown) => swr.read(key, options),
    writeSwrCache: (key: unknown, value: unknown) => swr.write(key, value),
}));

const KEY = 'day|2026-12-23|2026-12-23|1_2';
const IDENTITY = { domain: 'p.bitrix24.ru', userId: 5 };
const ENTRY = storageKeyOf(buildSnapshotStorageKey('digest', IDENTITY));
const HOUR = 60 * 60 * 1000;
const USER = { ID: 5 } as unknown as BXUser;

const day = (label: string) =>
    ({ generatedAt: label, warnings: [] }) as unknown as DigestReport;

const flush = () => new Promise<void>(resolve => setTimeout(resolve, 0));
const settle = async () => {
    await flush();
    await flush();
};

let storage: TestSnapshotStorage;

const makeStore = () => {
    const listener = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            report: reportReducer,
            department: departmentReducer,
            callingStatistics: callingStatisticsReducer,
            digest: digestReducer,
            reportSnapshot: reportSnapshotReducer,
        }),
        middleware: getDefault => getDefault().prepend(listener.middleware),
    });
    startReportSnapshotListeners(
        listener as unknown as ListenerMiddlewareInstance<
            RootState,
            AppDispatch,
            ThunkExtraArgument
        >,
    );
    store.dispatch(appActions.setAppData({ domain: IDENTITY.domain, user: USER }));
    return store;
};

beforeEach(() => {
    resetSnapshotMemory();
    storage = createTestSnapshotStorage();
    swr.read.mockReset();
    swr.write.mockReset();
    swr.read.mockImplementation((key: SwrCacheKey) => storage.read(key));
    swr.write.mockImplementation((key: SwrCacheKey, value: unknown) =>
        storage.write(key, value),
    );
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
    vi.restoreAllMocks();
});

const seedDay = (value: unknown, savedAt: number, requestKey = KEY) =>
    storage.seed(
        buildSnapshotStorageKey('digest', IDENTITY),
        { requestKey, value },
        savedAt,
    );

describe('снимок дайджеста', () => {
    it('день считается — цифры прошлого раза сразу, статус расчёта прежний; свежие заменяют', async () => {
        const savedAt = Date.now() - HOUR;
        seedDay(day('снимок'), savedAt);
        const store = makeStore();

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        store.dispatch(digestActions.queued({ requestKey: KEY }));
        await settle();

        expect(store.getState().digest.data).toEqual(day('снимок'));
        // Опрос очереди продолжается: статус — «в очереди», не «готово».
        expect(store.getState().digest.status).toBe('queued');
        expect(store.getState().reportSnapshot.digest).toEqual({
            requestKey: KEY,
            savedAt,
            phase: 'refreshing',
        });
        expect(swr.write).not.toHaveBeenCalled();

        store.dispatch(
            digestActions.arrived({ requestKey: KEY, data: day('свежие') }),
        );
        await settle();

        expect(store.getState().digest.data).toEqual(day('свежие'));
        expect(store.getState().reportSnapshot.digest).toBeNull();
        expect(storage.entries.get(ENTRY)?.value).toEqual({
            requestKey: KEY,
            value: day('свежие'),
        });
    });

    it('расчёт дня упал — снимок остаётся с предупреждением', async () => {
        seedDay(day('снимок'), Date.now() - HOUR);
        const store = makeStore();

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        await settle();
        store.dispatch(
            digestActions.failed({ requestKey: KEY, message: 'упал' }),
        );

        expect(store.getState().digest.status).toBe('error');
        expect(store.getState().digest.data).toEqual(day('снимок'));
        expect(store.getState().reportSnapshot.digest?.phase).toBe('failed');
    });

    it('другой день — снимок не показывается', async () => {
        seedDay(day('вчера'), Date.now() - HOUR, 'day|2026-12-22|2026-12-22|1_2');
        const store = makeStore();

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        await settle();

        expect(store.getState().digest.data).toBeNull();
        expect(store.getState().reportSnapshot.digest).toBeNull();
    });

    it('снимок старше 7 суток — не показывается', async () => {
        seedDay(day('старый'), Date.now() - REPORT_SNAPSHOT_MAX_AGE_MS - HOUR);
        const store = makeStore();

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        await settle();

        expect(store.getState().digest.data).toBeNull();
    });

    it('свежий ответ раньше снимка — снимок поверх не ложится', async () => {
        seedDay(day('снимок'), Date.now() - HOUR);
        const store = makeStore();

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        store.dispatch(
            digestActions.arrived({ requestKey: KEY, data: day('свежие') }),
        );
        await settle();

        expect(store.getState().digest.data).toEqual(day('свежие'));
        expect(store.getState().reportSnapshot.digest).toBeNull();
    });

    it('«Смотреть как…» — снимок не читается и не пишется', async () => {
        seedDay(day('снимок'), Date.now() - HOUR);
        const store = makeStore();
        store.dispatch(appActions.setViewAsUser({ ID: 7 } as unknown as BXUser));

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        await settle();
        expect(store.getState().digest.data).toBeNull();

        store.dispatch(
            digestActions.arrived({ requestKey: KEY, data: day('чужие') }),
        );
        await settle();
        expect(swr.write).not.toHaveBeenCalled();
    });

    it('вход в «Смотреть как…», пока на экране снимок дня, — цифры снимка убираются, расчёт идёт дальше', async () => {
        seedDay(day('снимок'), Date.now() - HOUR);
        const store = makeStore();

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        await settle();
        expect(store.getState().digest.data).toEqual(day('снимок'));

        store.dispatch(appActions.setViewAsUser({ ID: 7 } as unknown as BXUser));
        await settle();

        expect(store.getState().digest.data).toBeNull();
        expect(store.getState().digest.status).toBe('loading');
        expect(store.getState().reportSnapshot.digest).toBeNull();
    });

    it('нет хранилища — день ждёт свежего расчёта, как раньше', async () => {
        swr.read.mockResolvedValue(null);
        const store = makeStore();

        store.dispatch(digestActions.pending({ requestKey: KEY }));
        await settle();

        expect(store.getState().digest.data).toBeNull();
        expect(store.getState().digest.status).toBe('loading');
    });
});
