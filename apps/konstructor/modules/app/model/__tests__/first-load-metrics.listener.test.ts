import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Стадии конструктора ставятся по действиям стора. */

const tracker = vi.hoisted(() => ({ mark: vi.fn(), failed: vi.fn() }));

vi.mock('../../lib/metrics/first-load', () => ({ firstLoad: tracker }));
vi.mock('@/modules/entities/catalog', async () => {
    const { createAction } = await import('@reduxjs/toolkit');
    return { initCatalog: { fulfilled: createAction('catalog/fulfilled') } };
});

import { appActions } from '../AppSlice';
import { startFirstLoadMetricsListener } from '../listeners/first-load-metrics.listener';

const setup = () => {
    const listener = createListenerMiddleware();
    const store = configureStore({
        reducer: (state = { snapshot: { status: 'loading' } }, action) =>
            action.type === 'snapshot/set'
                ? { snapshot: { status: 'none' } }
                : state,
        middleware: getDefault =>
            getDefault({ serializableCheck: false }).prepend(
                listener.middleware,
            ),
    });
    startFirstLoadMetricsListener(listener);
    return store;
};

describe('слушатель замера первой загрузки (конструктор)', () => {
    beforeEach(() => vi.clearAllMocks());

    it('стадии по действиям; слепок — один раз при готовности', () => {
        const store = setup();
        store.dispatch(appActions.portalSessionReady({ domain: 'd' }));
        store.dispatch({ type: 'catalog/fulfilled' });
        store.dispatch(appActions.setAppData({} as never));
        store.dispatch({ type: 'snapshot/set' });
        store.dispatch({ type: 'snapshot/set' });

        expect(tracker.mark.mock.calls.map(([stage]) => stage)).toStrictEqual([
            'session-ready',
            'catalog-ready',
            'app-data',
            'snapshot-ready',
        ]);
    });

    it('ошибка инициализации — ошибка замера', () => {
        setup().dispatch(
            appActions.setInitializedError({ errorMessage: 'x' }),
        );
        expect(tracker.failed).toHaveBeenCalledTimes(1);
    });
});
