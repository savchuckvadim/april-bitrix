import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * fetchDigest: признак `autoRefresh: true` уходит в тело запроса только
 * из тихого автообновления; обычное открытие и опрос очереди его не шлют.
 */

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('../lib/api/digest-helper', () => ({
    DigestHelper: class {
        get = get;
    },
}));
vi.mock('@/modules/entities/airtime', () => ({ safeSocketId: () => 'sock-1' }));
vi.mock('@/modules/app/lib/helper/logClient', () => ({ logClient: vi.fn() }));

import { fetchDigest, buildDigestRequestKey } from '../model/digest-thunks';

const USERS = [{ ID: 7 }, { ID: 3 }];
const DATE = '2026-12-22';

const makeState = (digest: Record<string, unknown> = {}) => ({
    app: { domain: 'p.bitrix24.ru', bitrix: { user: { ID: 1 } } },
    digest: {
        date: DATE,
        requestKey: null,
        status: 'idle',
        presentationsOpen: false,
        presentationsDays: [],
        ...digest,
    },
    department: { current: USERS, items: [] },
});

const run = async (
    options: Parameters<typeof fetchDigest>[0],
    digest: Record<string, unknown> = {},
) => {
    const state = makeState(digest);
    await fetchDigest(options)(
        vi.fn() as never,
        (() => state) as never,
    );
};

const sentBody = () => get.mock.calls.at(-1)?.[0] as Record<string, unknown>;

describe('fetchDigest: autoRefresh', () => {
    beforeEach(() => {
        get.mockReset();
        get.mockResolvedValue({ status: 'queued' });
    });

    const loaded = {
        requestKey: buildDigestRequestKey(DATE, USERS),
        status: 'ready',
    };

    it('автообновление шлёт autoRefresh: true', async () => {
        await run({ poll: true, autoRefresh: true }, loaded);

        expect(get).toHaveBeenCalledTimes(1);
        expect(sentBody().autoRefresh).toBe(true);
    });

    it('обычное открытие не шлёт autoRefresh', async () => {
        await run({});

        expect(get).toHaveBeenCalledTimes(1);
        expect(sentBody()).not.toHaveProperty('autoRefresh');
    });

    it('опрос очереди не шлёт autoRefresh', async () => {
        await run({ poll: true }, { ...loaded, status: 'queued' });

        expect(get).toHaveBeenCalledTimes(1);
        expect(sentBody()).not.toHaveProperty('autoRefresh');
    });

    it('«Пересчитать» не шлёт autoRefresh', async () => {
        await run({ forceRefresh: true }, loaded);

        expect(sentBody().forceRefresh).toBe(true);
        expect(sentBody()).not.toHaveProperty('autoRefresh');
    });
});
