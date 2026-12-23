import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXCompany, IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { ensureDocumentSigner, SIGNER_FALLBACK_NOTICE } from '@/modules/entities/deal';
import { appActions, appReducer } from '../../AppSlice';
import type { RootState } from '../../store';
import { setupDealAssigneeListener } from '../deal-assignee.listener';

/**
 * Ответственный сделки для подписи документов: на старте читается одним
 * запросом; формирование документа ждёт этого же запроса, при сбое читает
 * заново с двумя повторами, а так и не прочитав — подписывает текущим
 * пользователем и предупреждает менеджера.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    warning: vi.fn(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('sonner', () => ({ toast: { warning: mocks.warning } }));

const user = { ID: '5', NAME: 'Текущий' } as IBXUser;
const assignee = { ID: '12', NAME: 'Ответственный', EMAIL: 'boss@april.ru' } as IBXUser;
const DEAL = { ID: 700, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
const COMPANY = { ID: '9', ASSIGNED_BY_ID: '7' } as unknown as IBXCompany;
const NO_RETRY_PAUSE = { delayMs: 0 };

const deferred = <T>() => {
    let resolve: (value: T) => void = () => undefined;
    let reject: (reason: unknown) => void = () => undefined;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
};

const flush = async () => {
    for (let step = 0; step < 5; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
};

const makeStore = () => {
    const listenerMiddleware = createListenerMiddleware();
    setupDealAssigneeListener(listenerMiddleware);
    const initial = { app: appReducer(undefined, { type: '@@init' }) } as RootState;
    const store = configureStore({
        reducer: (current: RootState = initial, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listenerMiddleware.middleware),
    });
    return store;
};

const start = (store: ReturnType<typeof makeStore>, deal: IBXDeal | null = DEAL) =>
    store.dispatch(
        appActions.setAppData({ domain: 'gsr.bitrix24.ru', user, deal, company: COMPANY, dealId: deal ? 700 : null }),
    );

describe('ответственный сделки: старт и формирование документа', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    it('на старте другой ответственный читается одним запросом', async () => {
        mocks.getByIds.mockResolvedValue([assignee]);
        const store = makeStore();
        start(store);
        expect(store.getState().app.bitrix.assigneeStatus).toBe('loading');
        await flush();
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
        expect(mocks.getByIds.mock.calls[0]?.[0]).toEqual([12]);
        expect(store.getState().app.bitrix.assigneeStatus).toBe('ready');
        expect(store.getState().app.bitrix.assignedUser).toEqual(assignee);
    });

    it('сделки нет — читать некого, документ подписывает текущий пользователь', async () => {
        const store = makeStore();
        start(store, null);
        const signer = await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE));
        expect(signer).toEqual(user);
        expect(mocks.getByIds).not.toHaveBeenCalled();
        expect(mocks.warning).not.toHaveBeenCalled();
    });

    it('ответственный читается — документ ждёт того же запроса, второго не шлёт', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise);
        const store = makeStore();
        start(store);

        let settled = false;
        const pending = store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE)).then(signer => {
            settled = true;
            return signer;
        });
        await flush();
        expect(settled).toBe(false);

        read.resolve([assignee]);
        expect(await pending).toEqual(assignee);
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
        expect(mocks.warning).not.toHaveBeenCalled();
    });

    it('ответственный уже прочитан — подписант сразу, без запросов', async () => {
        mocks.getByIds.mockResolvedValue([assignee]);
        const store = makeStore();
        start(store);
        await flush();
        mocks.getByIds.mockClear();

        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual(assignee);
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });

    it('стартовое чтение упало — документ перечитывает ответственного с повторами', async () => {
        mocks.getByIds
            .mockRejectedValueOnce(new Error('QUERY_LIMIT_EXCEEDED'))
            .mockRejectedValueOnce(new Error('QUERY_LIMIT_EXCEEDED'))
            .mockResolvedValueOnce([assignee]);
        const store = makeStore();
        start(store);
        await flush();
        expect(store.getState().app.bitrix.assigneeStatus).toBe('failed');

        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual(assignee);
        expect(mocks.getByIds).toHaveBeenCalledTimes(3);
        expect(store.getState().app.bitrix.assigneeStatus).toBe('ready');
        expect(mocks.warning).not.toHaveBeenCalled();
    });

    it('чтение в пути упало — документ повторяет, не дожидаясь нового нажатия', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise).mockResolvedValueOnce([assignee]);
        const store = makeStore();
        start(store);

        const pending = store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE));
        read.reject(new Error('network'));

        expect(await pending).toEqual(assignee);
        expect(mocks.getByIds).toHaveBeenCalledTimes(2);
    });

    it('так и не прочитался — подписывает текущий пользователь, менеджер получает предупреждение', async () => {
        mocks.getByIds.mockRejectedValue(new Error('network'));
        const store = makeStore();
        start(store);
        await flush();

        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual(user);
        // стартовое чтение + первая попытка документа + два повтора
        expect(mocks.getByIds).toHaveBeenCalledTimes(4);
        expect(store.getState().app.bitrix.assigneeStatus).toBe('failed');
        await flush();
        expect(mocks.warning).toHaveBeenCalledTimes(1);
        expect(mocks.warning.mock.calls[0]?.[0]).toBe(SIGNER_FALLBACK_NOTICE);
    });

    it('ответственный сделки — сам пользователь: без чтения и без предупреждения', async () => {
        const store = makeStore();
        start(store, { ...DEAL, ASSIGNED_BY_ID: '5' } as IBXDeal);
        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual(user);
        expect(mocks.getByIds).not.toHaveBeenCalled();
        expect(mocks.warning).not.toHaveBeenCalled();
    });
});
