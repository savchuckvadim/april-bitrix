import { beforeEach, describe, expect, it, vi } from 'vitest';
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
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import callingStatisticsReducer, {
    callingStatisticsActions,
} from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import type { ReportCallingData } from '@/modules/entities/calling-statistics/type/calling-type';
import { conversionsReducer } from '@/modules/feature/report-conversions/model/conversions-slice';
import { portalViewReducer } from '@/modules/feature/portal-view/model/portal-view-slice';
import { reportAwardsReducer } from '../../report-awards-slice';
import { startReportAwardsListener } from '../awards.listener';

/*
 * Награды — из командной конверсии по событиям И звонкам. Пока звонки
 * грузятся (после смены ключа они очищены) или не загрузились, награды не
 * пересчитываются по пустым данным — иначе вышли бы чужие «чемпионы» и
 * «зоны роста». Когда пришли оба источника — считаются как раньше.
 */

const { buildAwards } = vi.hoisted(() => ({
    buildAwards: vi.fn(() => ({ 1: { zone: { stepLabel: 'A → B', percent: 10 } } })),
}));

vi.mock('../../../lib/build-awards.util', () => ({ buildAwards }));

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
            conversions: conversionsReducer,
            portalView: portalViewReducer,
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

const REPORT = [
    { user: { ID: '1' }, userName: 'Иванов', kpi: [] },
] as unknown as ReportData[];
const CALLINGS = [
    { user: { ID: '1' }, callings: [] },
] as unknown as ReportCallingData[];

const loadEvents = (store: TestStore) =>
    store.dispatch(
        reportActions.setFetchedReport({
            report: REPORT,
            dateFieldId: '',
            actionFieldId: '',
        }),
    );

beforeEach(() => {
    buildAwards.mockClear();
});

describe('награды ждут оба источника', () => {
    it('события пришли, звонки грузятся — награды не считаются', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setLoading(true));
        loadEvents(store);

        expect(buildAwards).not.toHaveBeenCalled();
        expect(store.getState().reportAwards.byUserId).toEqual({});
    });

    it('звонки пришли следом — награды посчитаны', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setLoading(true));
        loadEvents(store);
        store.dispatch(callingStatisticsActions.setFetched(CALLINGS));

        expect(buildAwards).toHaveBeenCalledTimes(1);
        expect(store.getState().reportAwards.byUserId).toHaveProperty('1');
    });

    it('звонки не загрузились — награды не считаются', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setLoading(true));
        store.dispatch(callingStatisticsActions.setFailed());
        loadEvents(store);

        expect(buildAwards).not.toHaveBeenCalled();
        expect(store.getState().reportAwards.byUserId).toEqual({});
    });

    it('запрос звонков по новому ключу (загрузка, потом очистка — как в запросе) — награды прежнего сброшены и не пересчитаны по пустым звонкам', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setFetched(CALLINGS));
        loadEvents(store);
        expect(store.getState().reportAwards.byUserId).toHaveProperty('1');
        buildAwards.mockClear();

        store.dispatch(callingStatisticsActions.setLoading(true));
        store.dispatch(callingStatisticsActions.clearData());
        expect(buildAwards).not.toHaveBeenCalled();
        expect(store.getState().reportAwards.byUserId).toEqual({});
    });
});
