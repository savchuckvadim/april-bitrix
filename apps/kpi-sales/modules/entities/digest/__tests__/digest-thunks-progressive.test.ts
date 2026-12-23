import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DigestResponse } from '../model';
import type { DigestState } from '../model/digest-slice';
import { digestReport, partialAfterBase, partialAfterTasks } from './digest-report.fixture';

/**
 * Дайджест по частям на стороне запроса: запрос с progressive, partial →
 * показ + опрос не гаснет, итог по опросу; WS partial / done / error.
 * Сеть замокана, стор — настоящий редьюсер в простой обёртке.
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

import { digestActions, digestReducer } from '../model/digest-slice';
import {
    DIGEST_POLL_INTERVAL_MS,
    buildDigestRequestKey,
    fetchDigest,
    pollDigestNow,
} from '../model/digest-thunks';
import {
    DIGEST_WS_EVENTS,
    handleDigestDone,
    handleDigestError,
    handleDigestPartial,
} from '../model/listeners/digest-ws.handlers';

const USERS = [{ ID: 2 }, { ID: 1 }];
const DATE = '2026-12-23';
const KEY = buildDigestRequestKey(DATE, USERS);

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
        /** Обычный экшен (смена дня и т. п.). */
        act: (action: unknown): void => {
            dispatch(action);
        },
        dispatch: dispatch as never,
    };
};

/** Дать досчитаться цепочке await внутри thunk'а. */
const flush = async () => {
    for (let tick = 0; tick < 10; tick += 1) await Promise.resolve();
};

describe('fetchDigest: дайджест по частям', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        get.mockReset();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('запрос уходит с progressive: true', async () => {
        get.mockResolvedValue({ status: 'queued', requestKey: KEY });
        const store = makeStore();
        await store.run(fetchDigest());
        expect(get.mock.calls[0]?.[0]).toMatchObject({ progressive: true });
    });

    it('partial → данные на экране и опрос продолжается до итога', async () => {
        const partial = partialAfterBase();
        const final = digestReport({ generatedAt: '2026-12-23T09:00:40.000Z' });
        get.mockResolvedValueOnce({ status: 'partial', data: partial, requestKey: KEY })
            .mockResolvedValueOnce({ status: 'partial', data: partial, requestKey: KEY })
            .mockResolvedValueOnce({ status: 'ready', data: final, requestKey: KEY });
        const store = makeStore();

        await store.run(fetchDigest());
        expect(store.state.digest.status).toBe('partial');
        expect(store.state.digest.data).toEqual(partial);

        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        await flush();
        expect(get).toHaveBeenCalledTimes(2);
        expect(store.state.digest.status).toBe('partial');

        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        await flush();
        expect(get).toHaveBeenCalledTimes(3);
        expect(store.state.digest.status).toBe('ready');
        expect(store.state.digest.data).toEqual(final);

        // Итог — опрос погас.
        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS * 2);
        expect(get).toHaveBeenCalledTimes(3);
    });

    it('опоздавший ответ прежнего дня не гасит опрос нового', async () => {
        const dayTwo = '2026-12-24';
        let answerOld: (value: DigestResponse) => void = () => undefined;
        get.mockResolvedValueOnce({ status: 'partial', data: partialAfterBase(), requestKey: KEY })
            .mockImplementationOnce(
                () =>
                    new Promise<DigestResponse>(resolve => {
                        answerOld = resolve;
                    }),
            )
            .mockResolvedValue({
                status: 'queued',
                requestKey: buildDigestRequestKey(dayTwo, USERS),
            });
        const store = makeStore();
        await store.run(fetchDigest());

        // Опрос первого дня ушёл и висит.
        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        expect(get).toHaveBeenCalledTimes(2);

        // Перелистнули на второй день: он в очереди, опрос поставлен.
        store.act(digestActions.setDate(dayTwo));
        await store.run(fetchDigest());
        expect(get).toHaveBeenCalledTimes(3);
        expect(store.state.digest.status).toBe('queued');

        // Опоздавший ответ первого дня — мимо экрана и мимо опроса.
        answerOld({ status: 'partial', data: partialAfterTasks(), requestKey: KEY });
        await flush();
        expect(store.state.digest.data).toBeNull();

        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        await flush();
        expect(get).toHaveBeenCalledTimes(4);
        expect(get.mock.calls[3]?.[0]).toMatchObject({ filters: { date: dayTwo } });
    });

    it('опоздавший queued прежнего дня тоже не гасит опрос нового', async () => {
        const dayTwo = '2026-12-24';
        let answerOld: (value: DigestResponse) => void = () => undefined;
        get.mockImplementationOnce(
            () =>
                new Promise<DigestResponse>(resolve => {
                    answerOld = resolve;
                }),
        ).mockResolvedValue({
            status: 'queued',
            requestKey: buildDigestRequestKey(dayTwo, USERS),
        });
        const store = makeStore();
        const first = store.run(fetchDigest());

        store.act(digestActions.setDate(dayTwo));
        await store.run(fetchDigest());
        answerOld({ status: 'queued', requestKey: KEY });
        await first;

        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        await flush();
        expect(get).toHaveBeenCalledTimes(3);
        expect(get.mock.calls[2]?.[0]).toMatchObject({ filters: { date: dayTwo } });
    });

    it('WS done без данных при partial — немедленный повторный POST', async () => {
        get.mockResolvedValueOnce({ status: 'partial', data: partialAfterBase(), requestKey: KEY })
            .mockResolvedValueOnce({ status: 'ready', data: digestReport(), requestKey: KEY });
        const store = makeStore();
        await store.run(fetchDigest());

        await store.run(pollDigestNow());
        await flush();
        expect(get).toHaveBeenCalledTimes(2);
        expect(store.state.digest.status).toBe('ready');
    });
});

describe('WS дайджеста: partial / done / error', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        get.mockReset();
        get.mockResolvedValue({ status: 'queued', requestKey: KEY });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('событие partial — отдельное от done (как на бэке)', () => {
        expect(DIGEST_WS_EVENTS.PARTIAL).toBe('kpi-report:digest:partial');
        expect(DIGEST_WS_EVENTS.DONE).toBe('kpi-report:digest:done');
    });

    it('partial показывает данные и ждёт, done — итог', async () => {
        const store = makeStore();
        await store.run(fetchDigest());
        expect(store.state.digest.status).toBe('queued');

        handleDigestPartial(store.dispatch, { requestKey: KEY, data: partialAfterBase() });
        expect(store.state.digest.status).toBe('partial');
        expect(store.state.digest.data?.sections?.tasks).toBe('pending');

        const final = digestReport({ generatedAt: '2026-12-23T09:00:40.000Z' });
        handleDigestDone(store.dispatch, { requestKey: KEY, data: final });
        expect(store.state.digest.status).toBe('ready');
        expect(store.state.digest.data).toEqual(final);
    });

    it('partial без данных или без ключа — ничего не меняет', async () => {
        const store = makeStore();
        await store.run(fetchDigest());
        handleDigestPartial(store.dispatch, { requestKey: KEY });
        handleDigestPartial(store.dispatch, undefined);
        expect(store.state.digest.status).toBe('queued');
    });

    it('partial чужого ключа (другой день) — мимо', async () => {
        const store = makeStore();
        await store.run(fetchDigest());
        handleDigestPartial(store.dispatch, {
            requestKey: buildDigestRequestKey('2026-12-22', USERS),
            data: partialAfterBase(),
        });
        expect(store.state.digest.status).toBe('queued');
        expect(store.state.digest.data).toBeNull();
    });

    it('сбой опроса, потом WS partial — опрос снова идёт до итога', async () => {
        const final = digestReport({ generatedAt: '2026-12-23T09:00:40.000Z' });
        get.mockReset();
        get.mockResolvedValueOnce({ status: 'partial', data: partialAfterBase(), requestKey: KEY })
            .mockRejectedValueOnce(new Error('502 Bad Gateway'))
            .mockResolvedValue({ status: 'ready', data: final, requestKey: KEY });
        const store = makeStore();
        await store.run(fetchDigest());

        // Опрос упал по сети — статус error, таймер не перепланирован.
        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        await flush();
        expect(store.state.digest.status).toBe('error');

        // Сокет жив: пришёл промежуточный после задач — показан и опрос снова идёт.
        handleDigestPartial(store.dispatch, {
            requestKey: KEY,
            data: partialAfterTasks({ generatedAt: '2026-12-23T09:00:20.000Z' }),
        });
        expect(store.state.digest.status).toBe('partial');

        await vi.advanceTimersByTimeAsync(DIGEST_POLL_INTERVAL_MS);
        await flush();
        expect(get).toHaveBeenCalledTimes(3);
        expect(store.state.digest.status).toBe('ready');
        expect(store.state.digest.data).toEqual(final);
    });

    it('error — статус error, показанное остаётся', async () => {
        const store = makeStore();
        await store.run(fetchDigest());
        handleDigestPartial(store.dispatch, { requestKey: KEY, data: partialAfterBase() });
        handleDigestError(store.dispatch, { requestKey: KEY });
        expect(store.state.digest.status).toBe('error');
        expect(store.state.digest.error).toBe('Расчёт дайджеста упал');
        expect(store.state.digest.data).not.toBeNull();
    });
});
