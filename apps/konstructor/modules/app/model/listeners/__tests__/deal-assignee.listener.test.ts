import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXCompany, IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { ensureDocumentSigner, resetEmployeeReads } from '@/modules/entities/deal';
import { appActions, appReducer } from '../../AppSlice';
import type { RootState } from '../../store';
import { setupDealAssigneeListener } from '../deal-assignee.listener';

/**
 * Ответственный сделки для подписи документов: на старте читается одним
 * запросом; формирование документа ждёт этого же запроса (не дольше общего
 * предела), при сбое читает заново с двумя повторами, пустой ответ принимает
 * сразу. Не вышло — запасной ход: текущий пользователь (его подтверждает
 * менеджер, см. document-signer-confirm.test).
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));

const user = { ID: '5', NAME: 'Текущий' } as IBXUser;
const assignee = { ID: '12', NAME: 'Ответственный', EMAIL: 'boss@april.ru' } as IBXUser;
const nextAssignee = { ID: '31', NAME: 'Новый' } as IBXUser;
const DEAL = { ID: 700, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
const COMPANY = { ID: '9', ASSIGNED_BY_ID: '7' } as unknown as IBXCompany;
const NO_RETRY_PAUSE = { delayMs: 0 };
const never = () => new Promise<IBXUser[]>(() => undefined);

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
    return configureStore({
        reducer: (current: RootState = initial, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listenerMiddleware.middleware),
    });
};

const start = (
    store: ReturnType<typeof makeStore>,
    deal: IBXDeal | null = DEAL,
    dealId: number | null = deal ? 700 : null,
) => store.dispatch(appActions.setAppData({ domain: 'gsr.bitrix24.ru', user, deal, company: COMPANY, dealId }));

describe('ответственный сделки: старт и формирование документа', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.useRealTimers();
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
        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual({ kind: 'resolved', user });
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });

    it('сделка задана, но не прочиталась — сразу запасной ход, без запросов', async () => {
        const store = makeStore();
        start(store, null, 700);
        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual({
            kind: 'fallback',
            user,
            reason: 'deal-unread',
        });
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });

    it('ответственный читается — документ ждёт того же запроса, второго не шлёт', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise);
        const store = makeStore();
        start(store);

        let settled = false;
        const pending = store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE)).then(result => {
            settled = true;
            return result;
        });
        await flush();
        expect(settled).toBe(false);

        read.resolve([assignee]);
        expect(await pending).toEqual({ kind: 'resolved', user: assignee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
    });

    it('ответственный уже прочитан — подписант сразу, без запросов', async () => {
        mocks.getByIds.mockResolvedValue([assignee]);
        const store = makeStore();
        start(store);
        await flush();
        mocks.getByIds.mockClear();

        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual({ kind: 'resolved', user: assignee });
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

        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual({ kind: 'resolved', user: assignee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(3);
        expect(store.getState().app.bitrix.assigneeStatus).toBe('ready');
    });

    it('чтение в пути упало — документ повторяет, не дожидаясь нового нажатия', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise).mockResolvedValueOnce([assignee]);
        const store = makeStore();
        start(store);

        const pending = store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE));
        read.reject(new Error('network'));

        expect(await pending).toEqual({ kind: 'resolved', user: assignee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(2);
    });

    it('так и не прочитался — запасной ход с текущим пользователем', async () => {
        mocks.getByIds.mockRejectedValue(new Error('network'));
        const store = makeStore();
        start(store);
        await flush();

        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual({
            kind: 'fallback',
            user,
            reason: 'failed',
        });
        // стартовое чтение + первая попытка документа + два повтора
        expect(mocks.getByIds).toHaveBeenCalledTimes(4);
        expect(store.getState().app.bitrix.assigneeStatus).toBe('failed');
    });

    it('сотрудник не найден — без повторов; следующий документ тоже без запроса', async () => {
        mocks.getByIds.mockResolvedValue([]);
        const store = makeStore();
        start(store);
        await flush();

        const fallback = { kind: 'fallback', user, reason: 'missing' };
        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual(fallback);
        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual(fallback);
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
    });

    it('зависший user.get — запасной ход по общему пределу, документ не висит', async () => {
        vi.useFakeTimers();
        mocks.getByIds.mockImplementation(never);
        const store = makeStore();
        start(store);

        const pending = store.dispatch(ensureDocumentSigner({ timeoutMs: 6000 }));
        await vi.advanceTimersByTimeAsync(6000);
        expect(await pending).toEqual({ kind: 'fallback', user, reason: 'timeout' });
        expect(store.getState().app.bitrix.assigneeStatus).toBe('failed');

        // запись чтения в пути сброшена: следующая попытка шлёт новый запрос
        mocks.getByIds.mockResolvedValue([assignee]);
        const retry = store.dispatch(ensureDocumentSigner({ timeoutMs: 6000 }));
        await vi.advanceTimersByTimeAsync(0);
        expect(await retry).toEqual({ kind: 'resolved', user: assignee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(2);
    });

    it('сделка сменилась во время ожидания — ждём ответственного новой сделки', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise).mockResolvedValue([nextAssignee]);
        const store = makeStore();
        start(store);

        const pending = store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE));
        store.dispatch(appActions.setDeal({ ...DEAL, ID: 701, ASSIGNED_BY_ID: '31' } as IBXDeal));
        read.resolve([assignee]);

        expect(await pending).toEqual({ kind: 'resolved', user: nextAssignee });
        expect(store.getState().app.bitrix.assignedUser).toEqual(nextAssignee);
    });

    it('сделка сменилась дважды — запасной ход', async () => {
        const first = deferred<IBXUser[]>();
        const second = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
        const store = makeStore();
        start(store);

        const pending = store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE));
        store.dispatch(appActions.setDeal({ ...DEAL, ID: 701, ASSIGNED_BY_ID: '31' } as IBXDeal));
        first.resolve([assignee]);
        await flush();
        store.dispatch(appActions.setDeal({ ...DEAL, ID: 702, ASSIGNED_BY_ID: '44' } as IBXDeal));
        second.resolve([nextAssignee]);

        expect(await pending).toEqual({ kind: 'fallback', user, reason: 'deal-changed' });
    });

    it('ответственный сделки — сам пользователь: без чтения', async () => {
        const store = makeStore();
        start(store, { ...DEAL, ASSIGNED_BY_ID: '5' } as IBXDeal);
        expect(await store.dispatch(ensureDocumentSigner(NO_RETRY_PAUSE))).toEqual({ kind: 'resolved', user });
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });
});
