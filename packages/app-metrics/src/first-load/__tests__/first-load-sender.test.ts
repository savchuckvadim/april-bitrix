import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FirstLoadReport } from '../first-load.contract';
import { createFirstLoadSender } from '../first-load-sender';

const REPORT: FirstLoadReport = {
    front: 'kpi-sales',
    page: 'all',
    result: 'shown',
    delivery: 'ready',
    source: 'server',
    tab: 'visible',
    seconds: 4,
    stages: [],
};
const URL_EXPECTED = 'https://api.example/api/telemetry/first-load';

const send = (token: string | null = 'jwt', base = 'https://api.example/') =>
    createFirstLoadSender({ baseUrl: () => base, getToken: () => token })(
        REPORT,
    );

/** `Request` браузера с поддержкой keepalive или без неё. */
const stubRequest = (keepalive: boolean) => {
    class FakeRequest {}
    if (keepalive) {
        Object.defineProperty(FakeRequest.prototype, 'keepalive', {
            value: false,
        });
    }
    vi.stubGlobal('Request', FakeRequest);
};

const stubFetch = () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
        Promise.resolve({ status: 204 } as Response),
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
};

describe('отправка замера', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('fetch с keepalive и токеном, тело — ровно замер', () => {
        stubRequest(true);
        const fetchMock = stubFetch();
        send();

        const [url, init] = fetchMock.mock.calls[0] ?? [];
        expect(url).toBe(URL_EXPECTED);
        expect(init).toMatchObject({
            method: 'POST',
            keepalive: true,
            headers: { Authorization: 'Bearer jwt' },
        });
        expect(JSON.parse(String(init?.body))).toStrictEqual(REPORT);
    });

    it('без keepalive — sendBeacon text/plain без токена', async () => {
        stubRequest(false);
        const fetchMock = stubFetch();
        const sendBeacon = vi.fn<(url: string, body: Blob) => boolean>(() => true);
        vi.stubGlobal('navigator', { sendBeacon });
        send();

        expect(fetchMock).not.toHaveBeenCalled();
        const [url, blob] = sendBeacon.mock.calls[0] ?? [];
        expect(url).toBe(URL_EXPECTED);
        expect(blob?.type).toBe('text/plain');
        expect(JSON.parse((await blob?.text()) ?? '')).toStrictEqual(REPORT);
    });

    it('без keepalive и sendBeacon — обычный запрос', () => {
        stubRequest(false);
        const fetchMock = stubFetch();
        vi.stubGlobal('navigator', {});
        send(null);

        const init = fetchMock.mock.calls[0]?.[1];
        expect(init).not.toHaveProperty('keepalive');
        expect(init?.headers).not.toHaveProperty('Authorization');
    });

    it('сбои и пустой адрес глотаются молча', async () => {
        stubRequest(true);
        const error = vi.spyOn(console, 'error');
        const fetchMock = vi.fn(() => Promise.reject(new Error('сеть')));
        vi.stubGlobal('fetch', fetchMock);
        expect(() => send()).not.toThrow();

        vi.stubGlobal('fetch', () => {
            throw new Error('синхронно');
        });
        expect(() => send()).not.toThrow();

        send('jwt', '');
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await Promise.resolve();
        expect(error).not.toHaveBeenCalled();
    });
});
