import { describe, expect, it } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import {
    appSettingsActions,
    appSettingsReducer,
    DEFAULT_KONSTRUCTOR_APP_CONFIG,
    type KonstructorAppConfig,
} from '@/modules/entities/app-settings';
import { rowSetActions, rowSetReducer } from '@/modules/entities/row-set';
import {
    compositionViewActions,
    compositionViewReducer,
    selectAlertLevels,
} from '@/modules/features/composition-editor/model/CompositionViewSlice';
import type { RootState } from '../../store';
import { setupAlertLevelsListener } from '../alert-levels.listener';

/**
 * Строгость предупреждений доходит до экранов из двух мест: настройки портала
 * и отдел сделки приходят в любом порядке, личный выбор сильнее обоих.
 */
const CONFIG: KonstructorAppConfig = {
    ...DEFAULT_KONSTRUCTOR_APP_CONFIG,
    alertLevels: {
        sales: { filling: 'errors', lt: 'warnings' },
        service: { filling: 'block', lt: 'errors' },
    },
};

const INIT = { type: '@@init' };

const makeStore = () => {
    const listenerMiddleware = createListenerMiddleware();
    setupAlertLevelsListener(listenerMiddleware);
    const initial = {
        appSettings: appSettingsReducer(undefined, INIT),
        rowSet: rowSetReducer(undefined, INIT),
        compositionView: compositionViewReducer(undefined, INIT),
    } as RootState;
    return configureStore({
        reducer: (state: RootState = initial, action: UnknownAction): RootState => ({
            ...state,
            appSettings: appSettingsReducer(state.appSettings, action),
            rowSet: rowSetReducer(state.rowSet, action),
            compositionView: compositionViewReducer(state.compositionView, action),
        }),
        middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware),
    });
};

describe('строгость предупреждений на портале', () => {
    it('до настроек — обычные предупреждения', () => {
        expect(selectAlertLevels(makeStore().getState())).toEqual({ filling: 'warnings', lt: 'warnings' });
    });

    it('настройки пришли: берётся строгость отдела сделки', () => {
        const store = makeStore();
        store.dispatch(appSettingsActions.loaded(CONFIG));
        expect(selectAlertLevels(store.getState())).toEqual(CONFIG.alertLevels.sales);

        store.dispatch(rowSetActions.setContext({ serviceDepartment: true }));
        expect(selectAlertLevels(store.getState())).toEqual(CONFIG.alertLevels.service);
    });

    it('отдел известен раньше настроек — порядок значения не имеет', () => {
        const store = makeStore();
        store.dispatch(rowSetActions.setContext({ serviceDepartment: true }));
        store.dispatch(appSettingsActions.loaded(CONFIG));
        expect(selectAlertLevels(store.getState())).toEqual(CONFIG.alertLevels.service);
    });

    it('личный выбор сильнее портала, невыбранная группа остаётся портальной', () => {
        const store = makeStore();
        store.dispatch(appSettingsActions.loaded(CONFIG));
        store.dispatch(
            compositionViewActions.set({
                mode: 'classic',
                showWeights: true,
                alerts: { filling: 'warnings', lt: null },
            }),
        );
        expect(selectAlertLevels(store.getState())).toEqual({ filling: 'warnings', lt: 'warnings' });
    });
});
