import { describe, expect, it } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import reportReducer, {
    reportActions,
} from '@/modules/entities/report/model/report-slice';
import callingStatisticsReducer from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import {
    reportAwardsActions,
    reportAwardsReducer,
} from '../../report-awards-slice';
import { startReportAwardsListener } from '../awards.listener';

/*
 * Награды считаются из данных отчёта. Данные очищены под запрос нового
 * периода/состава — награды прежнего не висят до ответа.
 */

interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
}

const makeStore = (): TestStore => {
    const listener = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            report: reportReducer,
            callingStatistics: callingStatisticsReducer,
            reportAwards: reportAwardsReducer,
        }),
        middleware: getDefault => getDefault().prepend(listener.middleware),
    });
    startReportAwardsListener(
        listener as unknown as ListenerMiddlewareInstance<
            RootState,
            AppDispatch,
            ThunkExtraArgument
        >,
    );
    return store as unknown as TestStore;
};

describe('награды при очистке данных отчёта', () => {
    it('строки событий очищены — награды сброшены', () => {
        const store = makeStore();
        store.dispatch(reportAwardsActions.setAwards({ 1: {} }));
        store.dispatch(reportActions.clearReportData());

        expect(store.getState().reportAwards.byUserId).toEqual({});
    });
});
