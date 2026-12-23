import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Старт kpi-sales: пользователь фрейма и сессия портала — параллельно,
 * сокет — сразу после фрейма; во фрейме без пользователя/домена — ошибка и
 * никаких тестовых констант; dev вне фрейма — константы.
 */

const mocks = vi.hoisted(() => ({
    start: vi.fn(),
    bootstrapPortalSession: vi.fn(),
    initWSClient: vi.fn(),
    isProd: { value: true },
}));

vi.mock('@workspace/bitrix', () => ({ Bitrix: { start: mocks.start } }));
vi.mock('../../portal-session/portal-session', () => ({
    bootstrapPortalSession: mocks.bootstrapPortalSession,
}));
vi.mock('../../../model/ws-client', () => ({
    initWSClient: mocks.initWSClient,
}));
vi.mock('../../../consts/app-global', () => ({
    get IS_PROD() {
        return mocks.isProd.value;
    },
    TESTING_DOMAIN: 'test.bitrix24.ru',
    TESTING_USER: { ID: 1 },
}));

import { appActions } from '../../../model/AppSlice';
import {
    appInit,
    NON_AUTH_ERROR,
    NO_FRAME_USER_ERROR,
} from '../app-init.util';

type TestUser = { ID: number } | null;

/** Промис, который тест отпускает сам: «Битрикс ещё думает». */
const deferred = <T>() => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>(r => {
        resolve = r;
    });
    return { promise, resolve };
};

const startWith = (data: {
    domain?: string;
    user?: TestUser;
    inFrame: boolean;
    whenUser?: () => Promise<TestUser>;
}) =>
    mocks.start.mockResolvedValue({
        api: {
            getInitializedData: () => ({
                domain: data.domain,
                inFrame: data.inFrame,
            }),
            whenUser:
                data.whenUser ?? (() => Promise.resolve(data.user ?? null)),
        },
    });

/** Дать отработать уже разрешённым промисам. */
const flush = () => new Promise<void>(resolve => setTimeout(resolve, 0));

describe('appInit (kpi-sales)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.isProd.value = true;
        mocks.bootstrapPortalSession.mockResolvedValue(true);
        vi.spyOn(console, 'info').mockImplementation(() => undefined);
    });

    it('старт не ждёт user.current и не подставляет запасного пользователя', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: { ID: 5 }, inFrame: true });

        await appInit(vi.fn());

        expect(mocks.start).toHaveBeenCalledWith(
            'test.bitrix24.ru',
            { ID: 1 },
            { deferUser: true, strictUser: true },
        );
    });

    it('сессия портала и user.current стартуют одновременно', async () => {
        const user = deferred<TestUser>();
        const session = deferred<boolean>();
        startWith({
            domain: 'p.bitrix24.ru',
            inFrame: true,
            whenUser: () => user.promise,
        });
        mocks.bootstrapPortalSession.mockReturnValue(session.promise);
        const dispatch = vi.fn();

        const done = appInit(dispatch);
        await flush();

        // Пользователь ещё не пришёл, а обмен на сессию уже ушёл.
        expect(mocks.bootstrapPortalSession).toHaveBeenCalledTimes(1);
        expect(dispatch).not.toHaveBeenCalled();

        user.resolve({ ID: 5 });
        await flush();
        // Сессия ещё не готова — запросы к бэку без токена не уходят.
        expect(dispatch).not.toHaveBeenCalled();

        session.resolve(true);
        await done;
        expect(dispatch).toHaveBeenCalledWith(
            appActions.setAppData({
                domain: 'p.bitrix24.ru',
                user: { ID: 5 } as never,
            }),
        );
    });

    it('сокет подключается сразу после фрейма — до пользователя и сессии', async () => {
        const user = deferred<TestUser>();
        startWith({
            domain: 'p.bitrix24.ru',
            inFrame: true,
            whenUser: () => user.promise,
        });

        const done = appInit(vi.fn());
        await flush();

        expect(mocks.initWSClient).toHaveBeenCalledWith('p.bitrix24.ru');

        user.resolve({ ID: 5 });
        await done;
        expect(mocks.initWSClient).toHaveBeenCalledTimes(1);
    });

    it('пользователь пришёл из фрейма — данные приложения от него', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: { ID: 5 }, inFrame: true });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(
            appActions.setAppData({
                domain: 'p.bitrix24.ru',
                user: { ID: 5 } as never,
            }),
        );
    });

    it('во фрейме пользователь так и не пришёл — ошибка «Обновить», тестовый не подставляется', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: null, inFrame: true });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
    });

    it('пользователь не пришёл, а сессия ещё идёт — ошибка «Обновить» сразу, без ожидания сессии', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: null, inFrame: true });
        // Обмен сессии на медленном портале висит (на бэке до 15 с).
        const session = deferred<boolean>();
        mocks.bootstrapPortalSession.mockReturnValue(session.promise);
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(mocks.bootstrapPortalSession).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
        session.resolve(true);
    });

    it('во фрейме нет домена — ошибка, ни сокета, ни сессии', async () => {
        startWith({ domain: '', user: { ID: 5 }, inFrame: true });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
        expect(mocks.initWSClient).not.toHaveBeenCalled();
        expect(mocks.bootstrapPortalSession).not.toHaveBeenCalled();
    });

    it('сессия не открылась — приложение стартует (fail-open, как раньше)', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: { ID: 5 }, inFrame: true });
        mocks.bootstrapPortalSession.mockRejectedValue(new Error('сеть'));
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.setAppData({
                domain: 'p.bitrix24.ru',
                user: { ID: 5 } as never,
            }),
        );
    });

    it('вне фрейма на проде — «нет авторизации», сокет не подключается', async () => {
        startWith({ domain: '', user: { ID: 1 }, inFrame: false });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.setInitializedError({ errorMessage: NON_AUTH_ERROR }),
        );
        expect(mocks.initWSClient).not.toHaveBeenCalled();
    });

    it('dev вне фрейма — тестовые константы', async () => {
        mocks.isProd.value = false;
        startWith({ domain: '', user: null, inFrame: false });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.setAppData({
                domain: 'test.bitrix24.ru',
                user: { ID: 1 } as never,
            }),
        );
    });
});
