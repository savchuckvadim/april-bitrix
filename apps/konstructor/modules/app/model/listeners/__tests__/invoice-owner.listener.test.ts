import { configureStore, createListenerMiddleware, type ListenerMiddlewareInstance, type UnknownAction } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { snapshotActions, type SnapshotStatus } from '@/modules/entities/snapshot';
import { setupInvoiceOwnerListener } from '../invoice-owner.listener';

/** Поставщик номера счёта уходит в слепок сразу, без ожидания следующего сохранения. */

const mocks = vi.hoisted(() => ({ saveSnapshot: vi.fn() }));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: mocks.saveSnapshot,
}));

const OWNER = { number: 'Г1-16', providerId: '1' };

const dispatchOwned = (status: SnapshotStatus, patch: (state: RootState) => RootState = state => state) => {
    const base = rootStateWithVariants([], []);
    const state = patch({ ...base, snapshot: { ...base.snapshot, status } });
    const listenerMiddleware = createListenerMiddleware();
    setupInvoiceOwnerListener(listenerMiddleware as ListenerMiddlewareInstance);
    const store = configureStore({
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- состояние постоянное, проверяется только слушатель
        reducer: (current: RootState = state, _action: UnknownAction): RootState => current,
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listenerMiddleware.middleware),
    });
    store.dispatch(snapshotActions.invoiceNumberOwned(OWNER));
};

beforeEach(() => {
    mocks.saveSnapshot.mockReset();
    mocks.saveSnapshot.mockReturnValue(() => Promise.resolve(true));
});

describe('поставщик номера счёта → слепок', () => {
    it.each<SnapshotStatus>(['restored', 'none'])('слепок сделки %s: пишется сразу, вариант не трогается', status => {
        dispatchOwned(status);
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
        expect(mocks.saveSnapshot).toHaveBeenCalledWith({ variantsWrittenByCaller: true });
    });

    it.each<SnapshotStatus>(['idle', 'loading', 'error'])('слепок %s: запись затёрла бы сборку сделки, её нет', status => {
        dispatchOwned(status);
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
    });

    it('сборки нет: писать нечего', () => {
        dispatchOwned('none', state => ({
            ...state,
            rowSet: { ...state.rowSet, general: { ...state.rowSet.general, rows: [] } },
        }));
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
    });
});
