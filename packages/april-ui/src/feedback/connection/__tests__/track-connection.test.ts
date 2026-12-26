import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    CONNECTION_PROBE_INTERVAL_MS,
    CONNECTION_PROBE_TIMEOUT_MS,
    CONNECTION_RESTORED_MS,
    CONNECTION_RETRY_JITTER_MS,
    CONNECTION_WAIT_LIMIT_MS,
} from '../connection.const';
import { connectionStore } from '../connection.store';
import type {
    ConnectionPhase,
    TrackConnectionOptions,
} from '../connection.types';
import { resetConnectionTracking, trackConnection } from '../track-connection';
import {
    FakeInstance,
    createAbortSignal,
    failWith,
    offline,
    ok,
    requestError,
} from './fake-instance';

const READ = { url: '/api/deals', method: 'GET' };

let phases: ConnectionPhase[];
let unsubscribe: () => void;

const phase = () => connectionStore.getSnapshot();
/** Дать отработать промисам, не двигая часы. */
const flush = () => vi.advanceTimersByTimeAsync(0);

const createTracked = (
    id = 'back',
    options: Omit<TrackConnectionOptions, 'id'> = {},
): FakeInstance => {
    const instance = new FakeInstance();
    trackConnection(instance, { id, ...options });
    return instance;
};

/** Чем кончился запрос: ответ, ошибка или пока ничем. */
const watch = (request: Promise<unknown>) => {
    const outcome: { value?: unknown; error?: unknown; isSettled: boolean } = {
        isSettled: false,
    };
    request.then(
        value => Object.assign(outcome, { value, isSettled: true }),
        (error: unknown) => Object.assign(outcome, { error, isSettled: true }),
    );
    return outcome;
};

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', {});
    // Середина разброса: повтор уходит через 750 мс после восстановления.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    phases = [];
    unsubscribe = connectionStore.subscribe(() => phases.push(phase()));
});

afterEach(() => {
    unsubscribe();
    resetConnectionTracking();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe('разовый сбой', () => {
    it('ручка живости отвечает — пользователь ничего не видит, чтение повторяется', async () => {
        const instance = createTracked();
        instance.api = offline;
        const result = watch(instance.request(READ));
        await flush();
        instance.api = ok;
        await vi.advanceTimersByTimeAsync(CONNECTION_RETRY_JITTER_MS);

        expect(result.value).toMatchObject({ status: 200 });
        expect(instance.calls).toHaveLength(2);
        expect(instance.probes).toHaveLength(1);
        expect(phases).toEqual([]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('проверка идёт с коротким таймаутом и своей пометкой', async () => {
        const instance = createTracked();
        instance.api = offline;
        void watch(instance.request(READ));
        await flush();

        expect(instance.probes).toEqual([
            {
                url: '/api/health',
                method: 'GET',
                timeout: CONNECTION_PROBE_TIMEOUT_MS,
                connectionProbe: true,
            },
        ]);
    });
});

describe('бэкенд недоступен', () => {
    it('restoring → restored → online, таймеров не остаётся', async () => {
        const instance = createTracked();
        instance.api = offline;
        instance.health = offline;
        void watch(instance.request({ ...READ, method: 'POST' }));
        await flush();
        expect(phase()).toBe('restoring');

        instance.health = ok;
        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS);
        expect(phase()).toBe('restored');

        await vi.advanceTimersByTimeAsync(CONNECTION_RESTORED_MS - 1);
        expect(phase()).toBe('restored');
        await vi.advanceTimersByTimeAsync(1);
        expect(phases).toEqual(['restoring', 'restored', 'online']);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('ответ ручки живости не 200 — бэкенд всё ещё лежит', async () => {
        const instance = createTracked();
        instance.api = offline;
        instance.health = () => ({ status: 204 });
        void watch(instance.request(READ));
        await flush();

        expect(phase()).toBe('restoring');
    });

    it('новый обрыв во время «восстановлена» снова показывает restoring', async () => {
        const instance = createTracked();
        const post = { ...READ, method: 'POST' };
        instance.api = offline;
        instance.health = offline;
        void watch(instance.request(post));
        await flush();
        instance.health = ok;
        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS);
        instance.health = offline;
        void watch(instance.request(post));
        await vi.advanceTimersByTimeAsync(CONNECTION_RESTORED_MS);

        expect(phases).toEqual(['restoring', 'restored', 'restoring']);
    });

    it('обычный успешный ответ тоже поднимает источник', async () => {
        const instance = createTracked();
        instance.api = offline;
        instance.health = offline;
        void watch(instance.request({ ...READ, method: 'POST' }));
        await flush();
        instance.api = ok;
        await instance.request(READ);

        expect(phase()).toBe('restored');
        await vi.advanceTimersByTimeAsync(CONNECTION_RESTORED_MS * 2);
        expect(instance.probes).toHaveLength(1);
    });

    it('провал проверки не порождает новых проверок: цикл один на источник', async () => {
        const instance = createTracked();
        instance.api = offline;
        instance.health = offline;
        void watch(instance.request(READ));
        void watch(instance.request(READ));
        await flush();
        void watch(instance.request(READ));
        await flush();
        expect(instance.probes).toHaveLength(1);

        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS * 4);
        expect(instance.probes).toHaveLength(5);
        expect(instance.calls).toHaveLength(3);
    });
});

describe('чтение ждёт восстановления', () => {
    it('повторяется один раз и отдаёт ответ', async () => {
        const instance = createTracked();
        instance.api = offline;
        instance.health = offline;
        const result = watch(instance.request(READ));
        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS * 3);
        expect(result.isSettled).toBe(false);
        expect(instance.calls).toHaveLength(1);

        instance.api = ok;
        instance.health = ok;
        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS);
        // Связь уже есть, повтор ждёт своей случайной паузы.
        expect(phase()).toBe('restored');
        expect(instance.calls).toHaveLength(1);

        await vi.advanceTimersByTimeAsync(CONNECTION_RETRY_JITTER_MS / 2);
        expect(result.value).toMatchObject({ status: 200 });
        expect(instance.calls).toHaveLength(2);
        expect(instance.calls[1]).toMatchObject(READ);
    });

    it.each([undefined, 'get', 'HEAD'])(
        'метод %s — тоже чтение',
        async method => {
            const instance = createTracked();
            instance.api = offline;
            void watch(instance.request({ url: READ.url, method }));
            await vi.advanceTimersByTimeAsync(CONNECTION_RETRY_JITTER_MS);

            expect(instance.calls).toHaveLength(2);
        },
    );

    it.each([
        ['обрыв сети', offline],
        ['502', failWith(502)],
        ['503', failWith(503)],
    ])('%s: ждёт и повторяется один раз', async (_, fail) => {
        const instance = createTracked();
        instance.api = fail;
        instance.health = offline;
        const result = watch(instance.request(READ));
        await flush();
        expect(result.isSettled).toBe(false);
        expect(phase()).toBe('restoring');

        instance.api = ok;
        instance.health = ok;
        await vi.advanceTimersByTimeAsync(
            CONNECTION_PROBE_INTERVAL_MS + CONNECTION_RETRY_JITTER_MS,
        );
        expect(result.value).toMatchObject({ status: 200 });
        expect(instance.calls).toHaveLength(2);
    });

    it('повтор снова не дошёл — ошибка сразу, третьей попытки нет', async () => {
        const instance = createTracked();
        instance.api = offline;
        const result = watch(instance.request(READ));
        await vi.advanceTimersByTimeAsync(CONNECTION_WAIT_LIMIT_MS);

        expect(result.error).toMatchObject({ code: 'ERR_NETWORK' });
        expect(instance.calls).toHaveLength(2);
    });

    it('не дождалось за минуту — исходная ошибка', async () => {
        const instance = createTracked();
        const original = requestError({ ...READ }, { code: 'ERR_NETWORK' });
        instance.api = () => {
            throw original;
        };
        instance.health = offline;
        const result = watch(instance.request(READ));
        await vi.advanceTimersByTimeAsync(CONNECTION_WAIT_LIMIT_MS - 1);
        expect(result.isSettled).toBe(false);

        await vi.advanceTimersByTimeAsync(1);
        expect(result.error).toBe(original);
        expect(instance.calls).toHaveLength(1);
        expect(phase()).toBe('restoring');
    });

    it('отмена во время ожидания — исходная ошибка сразу', async () => {
        const instance = createTracked();
        const { signal, abort, listeners } = createAbortSignal();
        instance.api = offline;
        instance.health = offline;
        const result = watch(instance.request({ ...READ, signal }));
        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS);
        expect(result.isSettled).toBe(false);
        expect(listeners.size).toBe(1);
        abort();
        await flush();

        expect(result.error).toMatchObject({ code: 'ERR_NETWORK' });
        expect(instance.calls).toHaveLength(1);
        expect(listeners.size).toBe(0);
    });

    it('дождался — подписки на отмену не остаётся', async () => {
        const instance = createTracked();
        const { signal, listeners } = createAbortSignal();
        instance.api = offline;
        void watch(instance.request({ ...READ, signal }));
        await vi.advanceTimersByTimeAsync(CONNECTION_RETRY_JITTER_MS);

        expect(instance.calls).toHaveLength(2);
        expect(listeners.size).toBe(0);
    });

    it('отмена в паузе перед повтором — запрос не уходит', async () => {
        const instance = createTracked();
        const { signal, abort, listeners } = createAbortSignal();
        instance.api = offline;
        const result = watch(instance.request({ ...READ, signal }));
        await vi.advanceTimersByTimeAsync(CONNECTION_RETRY_JITTER_MS / 4);
        expect(result.isSettled).toBe(false);
        abort();
        await flush();

        expect(result.error).toMatchObject({ code: 'ERR_NETWORK' });
        expect(instance.calls).toHaveLength(1);
        expect(listeners.size).toBe(0);
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe('таймаут и 504: сервер перегружен, повтор добавил бы нагрузки', () => {
    const TIMEOUTS: [string, Parameters<typeof requestError>[1]][] = [
        ['ECONNABORTED', { code: 'ECONNABORTED' }],
        ['ETIMEDOUT', { code: 'ETIMEDOUT' }],
        ['504', { status: 504, code: 'ERR_BAD_RESPONSE' }],
    ];

    it.each(TIMEOUTS)(
        '%s: исходная ошибка сразу, но сбой виден источнику',
        async (_, details) => {
            const instance = createTracked();
            const original = requestError({ ...READ }, details);
            instance.api = () => {
                throw original;
            };
            instance.health = offline;
            const result = watch(instance.request(READ));
            await flush();
            expect(result.error).toBe(original);
            expect(instance.probes).toHaveLength(1);
            expect(phase()).toBe('restoring');

            instance.api = ok;
            instance.health = ok;
            await vi.advanceTimersByTimeAsync(CONNECTION_WAIT_LIMIT_MS);
            expect(phases).toEqual(['restoring', 'restored', 'online']);
            expect(instance.calls).toHaveLength(1);
        },
    );

    it.each(TIMEOUTS)(
        '%s при живом бэкенде — ни повтора, ни плашки',
        async (_, details) => {
            const instance = createTracked();
            instance.api = config => {
                throw requestError(config, details);
            };
            const result = watch(instance.request(READ));
            await vi.advanceTimersByTimeAsync(CONNECTION_WAIT_LIMIT_MS);

            expect(result.isSettled).toBe(true);
            expect(instance.calls).toHaveLength(1);
            expect(phases).toEqual([]);
        },
    );
});

describe('приложение запретило ждать (shouldWait)', () => {
    const createSelective = (): FakeInstance =>
        createTracked('back', { shouldWait: ({ url }) => url !== READ.url });

    it('ошибка сразу и без повтора, но сбой виден источнику', async () => {
        const instance = createSelective();
        const original = requestError({ ...READ }, { code: 'ERR_NETWORK' });
        instance.api = () => {
            throw original;
        };
        instance.health = offline;
        const result = watch(instance.request(READ));
        await flush();
        expect(result.error).toBe(original);
        expect(phase()).toBe('restoring');

        instance.api = ok;
        instance.health = ok;
        await vi.advanceTimersByTimeAsync(CONNECTION_WAIT_LIMIT_MS);
        expect(instance.calls).toHaveLength(1);
    });

    it('остальные чтения ждут как обычно', async () => {
        const instance = createSelective();
        instance.api = offline;
        instance.health = offline;
        const result = watch(instance.request({ ...READ, url: '/api/other' }));
        await flush();
        expect(result.isSettled).toBe(false);

        instance.api = ok;
        instance.health = ok;
        await vi.advanceTimersByTimeAsync(
            CONNECTION_PROBE_INTERVAL_MS + CONNECTION_RETRY_JITTER_MS,
        );
        expect(result.value).toMatchObject({ status: 200 });
    });

    it('разрешение ждать не отменяет запрета на повтор записи', async () => {
        const instance = createTracked('back', { shouldWait: () => true });
        instance.api = offline;
        const result = watch(instance.request({ ...READ, method: 'POST' }));
        await vi.advanceTimersByTimeAsync(CONNECTION_WAIT_LIMIT_MS);

        expect(result.error).toMatchObject({ code: 'ERR_NETWORK' });
        expect(instance.calls).toHaveLength(1);
    });
});

describe('что не повторяется и не считается обрывом', () => {
    it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
        '%s падает сразу и не повторяется',
        async method => {
            const instance = createTracked();
            instance.api = offline;
            instance.health = offline;
            const result = watch(instance.request({ ...READ, method }));
            await flush();
            expect(result.error).toMatchObject({ code: 'ERR_NETWORK' });
            expect(phase()).toBe('restoring');

            instance.api = ok;
            instance.health = ok;
            await vi.advanceTimersByTimeAsync(CONNECTION_WAIT_LIMIT_MS);
            expect(instance.calls).toHaveLength(1);
        },
    );

    it('отменённый запрос проверку не запускает', async () => {
        const instance = createTracked();
        instance.api = config => {
            throw requestError(config, { code: 'ERR_CANCELED' });
        };
        const result = watch(instance.request(READ));
        await flush();

        expect(result.error).toMatchObject({ code: 'ERR_CANCELED' });
        expect(instance.probes).toHaveLength(0);
    });

    it.each([
        [502, 1],
        [503, 1],
        [504, 1],
        [500, 0],
        [401, 0],
        [404, 0],
    ])('ответ %i — проверок: %i', async (status, probes) => {
        const instance = createTracked();
        instance.api = failWith(status);
        const result = watch(instance.request({ ...READ, method: 'POST' }));
        await flush();

        expect(result.error).toMatchObject({ response: { status } });
        expect(instance.probes).toHaveLength(probes);
    });
});

describe('несколько бэкендов', () => {
    it('restoring держится, пока не поднимутся оба', async () => {
        const first = createTracked('first');
        const second = createTracked('second');
        for (const instance of [first, second]) {
            instance.api = offline;
            instance.health = offline;
            void watch(instance.request({ ...READ, method: 'POST' }));
        }
        await flush();
        first.health = ok;
        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS);
        expect(phases).toEqual(['restoring']);

        second.health = ok;
        await vi.advanceTimersByTimeAsync(CONNECTION_PROBE_INTERVAL_MS);
        expect(phases).toEqual(['restoring', 'restored']);
    });
});

describe('подключение', () => {
    it('повторный вызов с тем же экземпляром ничего не делает', () => {
        const instance = createTracked();
        trackConnection(instance, { id: 'back' });

        expect(instance.interceptorCount).toBe(1);
    });

    it('на сервере ничего не делает', () => {
        vi.stubGlobal('window', undefined);

        expect(createTracked().interceptorCount).toBe(0);
    });

    it('путь ручки живости можно задать свой', async () => {
        const instance = new FakeInstance('/health');
        trackConnection(instance, { id: 'other', healthPath: '/health' });
        instance.api = offline;
        void watch(instance.request(READ));
        await flush();

        expect(instance.probes).toHaveLength(1);
    });
});
