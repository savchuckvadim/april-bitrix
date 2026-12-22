import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Старт kpi-sales: пользователь из фрейма — как раньше; во фрейме без
 * пользователя/домена — ошибка и никаких тестовых констант; dev вне фрейма —
 * константы.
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

const startWith = (data: {
    domain?: string;
    user?: { ID: number } | null;
    inFrame: boolean;
}) =>
    mocks.start.mockResolvedValue({
        api: { getInitializedData: () => data },
    });

describe('appInit (kpi-sales)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.isProd.value = true;
        mocks.bootstrapPortalSession.mockResolvedValue(true);
        vi.spyOn(console, 'info').mockImplementation(() => undefined);
    });

    it('старт просит не подставлять запасного пользователя во фрейме', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: { ID: 5 }, inFrame: true });

        await appInit(vi.fn());

        expect(mocks.start).toHaveBeenCalledWith(
            'test.bitrix24.ru',
            { ID: 1 },
            { strictUser: true },
        );
    });

    it('пользователь пришёл из фрейма — старт как раньше', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: { ID: 5 }, inFrame: true });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.setAppData({
                domain: 'p.bitrix24.ru',
                user: { ID: 5 } as never,
            }),
        );
        expect(mocks.initWSClient).toHaveBeenCalledWith(5, 'p.bitrix24.ru');
    });

    it('во фрейме нет пользователя — ошибка, тестовые константы не используются', async () => {
        startWith({ domain: 'p.bitrix24.ru', user: null, inFrame: true });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
        expect(mocks.initWSClient).not.toHaveBeenCalled();
        expect(mocks.bootstrapPortalSession).not.toHaveBeenCalled();
    });

    it('во фрейме нет домена — ошибка', async () => {
        startWith({ domain: '', user: { ID: 5 }, inFrame: true });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
        expect(mocks.initWSClient).not.toHaveBeenCalled();
    });

    it('вне фрейма на проде — «нет авторизации», как раньше', async () => {
        startWith({ domain: '', user: { ID: 1 }, inFrame: false });
        const dispatch = vi.fn();

        await appInit(dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.setInitializedError({ errorMessage: NON_AUTH_ERROR }),
        );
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
