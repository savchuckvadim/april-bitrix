import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DigestResponse } from '../model';
import type { DigestState } from '../model/digest-slice';
import { digestReport, partialAfterTasks } from './digest-report.fixture';

/**
 * Презентации по требованию на стороне запроса: обычный запрос — onDemand,
 * открытая подвкладка «Презентации»/«Продажи» (и прямая ссылка на неё) —
 * now; отложенные на экране догружаются тем же запросом с now; итог чужой
 * задачи onDemand вместо ожидаемого now — повтор; автообновление дня, для
 * которого подвкладка открывалась, — с now. Сеть замокана, стор — настоящий
 * редьюсер в простой обёртке.
 */

const { get } = vi.hoisted(() => ({
    get: vi.fn<(body: Record<string, unknown>) => Promise<DigestResponse>>(),
}));

vi.mock('../lib/api/digest-helper', () => ({
    DigestHelper: class {
        get = get;
    },
}));
vi.mock('@/modules/entities/airtime', () => ({ safeSocketId: () => 'sock-1' }));
vi.mock('@/modules/app/lib/helper/logClient', () => ({ logClient: vi.fn() }));

import { needsDigestPresentations } from '../lib/digest-presentations-mode.util';
import { settleDigestSections, digestSectionsOf } from '../lib/digest-sections.util';
import { isDigestBusy } from '../lib/digest-status.util';
import { digestActions, digestReducer } from '../model/digest-slice';
import { requestDigestPresentations } from '../model/digest-presentations.thunks';
import {
    DIGEST_POLL_INTERVAL_MS,
    buildDigestRequestKey,
    fetchDigest,
} from '../model/digest-thunks';
import { handleDigestDone } from '../model/listeners/digest-ws.handlers';

const USERS = [{ ID: 2 }, { ID: 1 }];
const DATE = '2026-12-23';
const KEY = buildDigestRequestKey(DATE, USERS);

/** Итог без презентаций: запрос onDemand, готовых в кэше не было. */
const deferredFinal = (generatedAt = '2026-12-23T09:00:10.000Z') =>
    digestReport({
        sales: null,
        sections: { tasks: 'ready', presentations: 'deferred' },
        generatedAt,
    });

interface TestState {
    app: { domain: string; bitrix: { user: { ID: number } } };
    digest: DigestState;
    department: { current: typeof USERS; items: [] };
}

/** Мини-стор: thunk'и и экшены через настоящий редьюсер дайджеста. */
const makeStore = () => {
    const state: TestState = {
        app: { domain: 'p.bitrix24.ru', bitrix: { user: { ID: 1 } } },
        digest: { ...digestReducer(undefined, { type: 'init' }), date: DATE },
        department: { current: USERS, items: [] },
    };
    const getState = () => state;
    const dispatch = (action: unknown): unknown => {
        if (typeof action === 'function') {
            return (action as (d: typeof dispatch, g: typeof getState) => unknown)(
                dispatch,
                getState,
            );
        }
        state.digest = digestReducer(state.digest, action as Parameters<typeof digestReducer>[1]);
        return action;
    };
    return {
        state,
        run: (thunk: unknown) => dispatch(thunk) as Promise<void>,
        dispatch: dispatch as never,
        /** Эффект подвкладки (useDigestPresentationsDemand) без React. */
        openTab: (open: boolean) => {
            dispatch(digestActions.presentationsTabChanged(open));
            if (needsDigestPresentations(state.digest)) dispatch(requestDigestPresentations());
        },
    };
};

/** Дать досчитаться цепочке await внутри thunk'а. */
const flush = async () => {
    for (let tick = 0; tick < 10; tick += 1) await Promise.resolve();
};

const sentBody = (call = -1) => get.mock.calls.at(call)?.[0] as Record<string, unknown>;

describe('fetchDigest: режим презентаций', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        get.mockReset();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('обычный запрос — onDemand', async () => {
        get.mockResolvedValue({ status: 'ready', data: deferredFinal(), requestKey: KEY });
        const store = makeStore();
        await store.run(fetchDigest());
        expect(sentBody()).toMatchObject({ presentations: 'onDemand', progressive: true });
        expect(store.state.digest.status).toBe('ready');
    });

    it('прямая ссылка на «Презентации»: вкладка отмечена до первого запроса — сразу now', async () => {
        get.mockResolvedValue({ status: 'ready', data: digestReport(), requestKey: KEY });
        const store = makeStore();
        store.openTab(true);
        await store.run(fetchDigest());
        expect(get).toHaveBeenCalledTimes(1);
        expect(sentBody().presentations).toBe('now');
    });

    it('открыли вкладку над отложенными — тот же запрос с now, во вкладке «загружается»', async () => {
        get.mockResolvedValueOnce({ status: 'ready', data: deferredFinal(), requestKey: KEY });
        const store = makeStore();
        await store.run(fetchDigest());

        const final = digestReport({ generatedAt: '2026-12-23T09:00:30.000Z' });
        get.mockResolvedValueOnce({
            status: 'partial',
            data: partialAfterTasks({ generatedAt: '2026-12-23T09:00:10.000Z' }),
            requestKey: KEY,
        }).mockResolvedValueOnce({ status: 'ready', data: final, requestKey: KEY });

        store.openTab(true);
        // Сразу, до ответа: раздел «загружается», запрос в работе.
        expect(store.state.digest.data?.sections?.presentations).toBe('pending');
        expect(isDigestBusy(store.state.digest.status)).toBe(true);
        await flush();

        expect(get).toHaveBeenCalledTimes(2);
        expect(sentBody()).toMatchObject({ presentations: 'now' });
        // Повторный POST без прелоадера и без «Пересчитать».
        expect(sentBody().forceRefresh).toBeUndefined();
        expect(store.state.digest.status).toBe('partial');
        expect(store.state.digest.data?.employees[0]!.done.total).toBe(3);

        // Опрос — тоже с now — забирает итог с презентациями.
        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        await flush();
        expect(get).toHaveBeenCalledTimes(3);
        expect(sentBody().presentations).toBe('now');
        expect(store.state.digest.status).toBe('ready');
        expect(store.state.digest.data?.sections?.presentations).toBe('ready');
    });

    it('открыли вкладку, а презентации уже готовы (прогрев) — лишнего запроса нет', async () => {
        get.mockResolvedValue({ status: 'ready', data: digestReport(), requestKey: KEY });
        const store = makeStore();
        await store.run(fetchDigest());
        store.openTab(true);
        expect(get).toHaveBeenCalledTimes(1);
    });

    it('ждали now, а пришёл итог чужой задачи onDemand (deferred) — повтор с now', async () => {
        get.mockResolvedValue({ status: 'queued', requestKey: KEY });
        const store = makeStore();
        store.openTab(true);
        await store.run(fetchDigest());
        expect(sentBody().presentations).toBe('now');

        // WS done от задачи onDemand, шедшей с тем же ключом.
        handleDigestDone(store.dispatch, { requestKey: KEY, data: deferredFinal() });
        expect(needsDigestPresentations(store.state.digest)).toBe(true);
        // Эффект подвкладки на это состояние.
        void store.run(requestDigestPresentations());
        await flush();

        expect(get).toHaveBeenCalledTimes(2);
        expect(sentBody().presentations).toBe('now');
        expect(store.state.digest.data?.sections?.presentations).toBe('pending');
    });

    it('ждали now, ушли с подвкладки до итога, а пришёл итог чужой задачи onDemand (deferred) — всё равно повтор с now', async () => {
        get.mockResolvedValue({ status: 'queued', requestKey: KEY });
        const store = makeStore();
        store.openTab(true);
        await store.run(fetchDigest());
        // Вернулись на «Сводку», пока задача onDemand с тем же ключом шла.
        store.openTab(false);

        handleDigestDone(store.dispatch, { requestKey: KEY, data: deferredFinal() });
        expect(needsDigestPresentations(store.state.digest)).toBe(true);
        void store.run(requestDigestPresentations());
        await flush();

        expect(get).toHaveBeenCalledTimes(2);
        expect(sentBody().presentations).toBe('now');
        expect(store.state.digest.data?.sections?.presentations).toBe('pending');
    });

    it('догрузка упала — «не загрузилось», без бесконечных повторов', async () => {
        get.mockResolvedValueOnce({ status: 'ready', data: deferredFinal(), requestKey: KEY })
            .mockRejectedValueOnce(new Error('сеть'));
        const store = makeStore();
        await store.run(fetchDigest());
        store.openTab(true);
        await flush();

        expect(store.state.digest.status).toBe('error');
        const parts = settleDigestSections(
            digestSectionsOf(store.state.digest.data!),
            isDigestBusy(store.state.digest.status),
        );
        expect(parts.presentations).toBe('failed');
        expect(needsDigestPresentations(store.state.digest)).toBe(false);
        expect(get).toHaveBeenCalledTimes(2);
    });

    it('вкладка закрыта — отложенные не догружаются', async () => {
        get.mockResolvedValue({ status: 'ready', data: deferredFinal(), requestKey: KEY });
        const store = makeStore();
        await store.run(fetchDigest());
        store.openTab(false);
        void store.run(requestDigestPresentations());
        await flush();
        expect(get).toHaveBeenCalledTimes(1);
        expect(store.state.digest.data?.sections?.presentations).toBe('deferred');
    });
});

describe('автообновление и презентации', () => {
    beforeEach(() => {
        get.mockReset();
        get.mockResolvedValue({ status: 'ready', data: digestReport(), requestKey: KEY });
    });

    it('вкладку презентаций не открывали — автообновление onDemand', async () => {
        const store = makeStore();
        await store.run(fetchDigest());
        await store.run(fetchDigest({ poll: true, autoRefresh: true }));
        expect(sentBody()).toMatchObject({ autoRefresh: true, presentations: 'onDemand' });
    });

    it('открывали для этого дня, сейчас открыта другая — автообновление с now', async () => {
        const store = makeStore();
        await store.run(fetchDigest());
        store.openTab(true);
        store.openTab(false); // ушли на «По часам»
        await store.run(fetchDigest({ poll: true, autoRefresh: true }));
        expect(sentBody()).toMatchObject({ autoRefresh: true, presentations: 'now' });
    });

    it('открывали для другого дня — этот день onDemand', async () => {
        const store = makeStore();
        store.state.digest = { ...store.state.digest, date: '2026-12-22' };
        store.openTab(true);
        store.openTab(false);
        store.state.digest = { ...store.state.digest, date: DATE };
        await store.run(fetchDigest());
        expect(sentBody().presentations).toBe('onDemand');
    });
});
