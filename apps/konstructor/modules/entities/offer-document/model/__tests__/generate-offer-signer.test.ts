import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import { setupDealAssigneeListener } from '@/modules/app/model/listeners/deal-assignee.listener';
import type { RootState } from '@/modules/app/model/store';
import { resetEmployeeReads } from '../../../deal';
import type { OfferManager } from '../../../document-payload';
import { recordOf, variantItems } from '../../lib/__fixtures__/variant-records';
import { rootStateWithVariantsAndTemplate } from '../../lib/__fixtures__/variants-state';
import { offerWordGenerateBlocker } from '../../lib/build-offer-request';
import { documentProviderReducer } from '../../../provider/model/DocumentProviderSlice';
import { documentProvidertAC } from '../../../provider';
import { offerDocumentReducer } from '../OfferDocumentSlice';
import { generateOfferDocument } from '../OfferDocumentThunk';

/**
 * «Сформировать КП» в Word: менеджер в подписи — ответственный сделки. Пока
 * он читается, запрос не уходит; так и не прочитался — окно подписи, и КП
 * уходит за подписью текущего пользователя только после «Подписать мной».
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generate: vi.fn<(request: { manager: OfferManager }) => Promise<{ operationId: string; result: null }>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('../../lib/api/offer-document-helper', () => ({
    OfferDocumentHelper: class {
        generate = mocks.generate;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => () => Promise.resolve(true),
}));

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший', EMAIL: 'me@april.ru' } as IBXUser;
const assignee = {
    ID: '12',
    NAME: 'Анна',
    LAST_NAME: 'Ответственная',
    EMAIL: 'anna@april.ru',
    WORK_PHONE: '+7 900 000-00-00',
    WORK_POSITION: 'Менеджер',
} as IBXUser;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;

const deferred = <T>() => {
    let resolve: (value: T) => void = () => undefined;
    const promise = new Promise<T>(res => {
        resolve = res;
    });
    return { promise, resolve };
};

const flush = async () => {
    for (let step = 0; step < 5; step += 1) await Promise.resolve();
};

/** Сделка с другим ответственным открыта: состояние документа готово к формированию. */
const makeStore = () => {
    const base = rootStateWithVariantsAndTemplate([recordOf(1, 102, 'buh')], variantItems);
    const listenerMiddleware = createListenerMiddleware();
    setupDealAssigneeListener(listenerMiddleware);
    const store = configureStore({
        reducer: (current: RootState = base, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            offerDocument: offerDocumentReducer(current.offerDocument, action),
            documentProvider: documentProviderReducer(current.documentProvider, action),
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listenerMiddleware.middleware),
    });
    const { app } = base;
    store.dispatch(
        appActions.setAppData({
            domain: app.domain,
            user,
            deal: DEAL,
            company: app.bitrix.company,
            dealId: app.dealId,
        }),
    );
    return store;
};

const sentManager = () => mocks.generate.mock.calls[0]?.[0]?.manager;

describe('КП в Word: подписант — ответственный сделки', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        mocks.generate.mockResolvedValue({ operationId: 'op-1', result: null });
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('состояние готово к формированию', () => {
        mocks.getByIds.mockResolvedValue([assignee]);
        expect(offerWordGenerateBlocker(makeStore().getState())).toBeNull();
    });

    it('пока ответственный читается, КП не уходит; ушло — с его именем, почтой и телефоном', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise);
        const store = makeStore();

        const pending = store.dispatch(generateOfferDocument());
        await flush();
        expect(mocks.generate).not.toHaveBeenCalled();

        read.resolve([assignee]);
        expect(await pending).toBe(true);
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
        expect(sentManager()).toEqual({
            name: 'Анна Ответственная',
            email: 'anna@april.ru',
            phone: '+7 900 000-00-00',
            position: 'Менеджер',
        });
        expect(store.getState().app.signerConfirm).toBeNull();
    });

    it('поставщика сменили, пока готовилось КП: запрос на прежнего не уходит, причина на экране', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise);
        const store = makeStore();
        const { current } = store.getState().documentProvider;

        const pending = store.dispatch(generateOfferDocument());
        store.dispatch(
            documentProvidertAC.setFetched({ providers: [{ ...current!, id: '2', name: 'Другой' }], currentId: '2' }),
        );
        read.resolve([assignee]);

        expect(await pending).toBe(false);
        expect(mocks.generate).not.toHaveBeenCalled();
        expect(store.getState().offerDocument.generate.error).toMatch(/Поставщика сменили/);
    });

    it('не прочитался — окно подписи; КП уходит за подписью текущего только после «Подписать мной»', async () => {
        vi.useFakeTimers();
        mocks.getByIds.mockRejectedValue(new Error('network'));
        const store = makeStore();

        const pending = store.dispatch(generateOfferDocument());
        await vi.runAllTimersAsync();
        expect(store.getState().app.signerConfirm).toEqual({ signerName: 'Пётр Открывший' });
        expect(mocks.generate).not.toHaveBeenCalled();

        store.dispatch(appActions.signerConfirmAnswered('self'));
        expect(await pending).toBe(true);
        expect(sentManager()?.name).toBe('Пётр Открывший');
        expect(sentManager()?.email).toBe('me@april.ru');
    });
});
