import { describe, expect, it } from 'vitest';
import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { rowSetActions, rowSetReducer } from '@/modules/entities/row-set/model/RowSetSlice';
import { snapshotActions, snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import { appActions, appReducer } from '../../AppSlice';
import { setupSessionResetListener } from '../session-reset.listener';

const makeStore = () => {
    const listeners = createListenerMiddleware();
    setupSessionResetListener(listeners);
    return configureStore({
        reducer: combineReducers({ app: appReducer, rowSet: rowSetReducer, snapshot: snapshotReducer }),
        middleware: getDefault => getDefault({ serializableCheck: false }).prepend(listeners.middleware),
    });
};

const appData = {
    domain: 'april-garant.bitrix24.ru',
    user: { ID: '1' } as IBXUser,
    deal: null,
    company: null,
    dealId: 7,
};

describe('сделка открыта заново (setAppData)', () => {
    it('записи слепка прошлой сессии, черновик «Параметров» и флаг экспресса забыты', () => {
        const store = makeStore();
        store.dispatch(snapshotActions.saveDone(undefined));
        store.dispatch(rowSetActions.setParamsDraft({ regionCode: null, complectType: 'prof', supplyKind: 'internet' }));
        store.dispatch(appActions.expressInvoiceStarted());
        expect(store.getState().snapshot.savedInSession).toBe(true);
        expect(store.getState().rowSet.paramsDraft).not.toBeNull();

        store.dispatch(appActions.setAppData(appData));

        expect(store.getState().snapshot.savedInSession).toBe(false);
        expect(store.getState().rowSet.paramsDraft).toBeNull();
        expect(store.getState().app.expressInvoice).toBe(false);
    });
});
