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
import {
    conversionsActions,
    conversionsReducer,
} from '@/modules/feature/report-conversions/model/conversions-slice';
import { portalViewReducer } from '@/modules/feature/portal-view/model/portal-view-slice';
import { reportAwardsReducer } from '../../report-awards-slice';
import { startReportAwardsListener } from '../awards.listener';

/*
 * Награды — из командной merged-конверсии. Если в цепочке есть звонковые
 * показатели, то пока звонки грузятся (после смены ключа они очищены) или
 * не загрузились, награды не пересчитываются по пустым данным — иначе вышли
 * бы чужие «чемпионы» и «зоны роста». Цепочка без звонковых показателей
 * (по умолчанию) звонков не ждёт.
 */

/** Цепочка со звонковым бакетом «> 30 сек». */
const CHAIN_WITH_CALLS = ['30', 'presentation_done', 'ev_success_done'];

const { buildAwards } = vi.hoisted(() => ({
    buildAwards: vi.fn(() => ({ 1: { zone: { stepLabel: 'A → B', percent: 10 } } })),
}));

vi.mock('../../../lib/build-awards.util', () => ({ buildAwards }));

interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
}

const makeStore = (codes: string[] = CHAIN_WITH_CALLS): TestStore => {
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
    store.dispatch(
        conversionsActions.setWidgetConfig({
            scope: 'merged',
            patch: { codes },
        }),
    );
    return store as unknown as TestStore;
};

const CALLINGS_FAILED = {
    kind: 'transport',
    keepsData: false,
    forceRefresh: false,
} as const;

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

describe('цепочка со звонками — награды ждут оба источника', () => {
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
        store.dispatch(callingStatisticsActions.setFailed(CALLINGS_FAILED));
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

describe('ошибка источника пересчитывает награды', () => {
    it('звонки упали после очистки — посчитанные раньше награды не висят', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setFetched(CALLINGS));
        loadEvents(store);
        expect(store.getState().reportAwards.byUserId).toHaveProperty('1');

        store.dispatch(callingStatisticsActions.setLoading(true));
        store.dispatch(callingStatisticsActions.clearData());
        store.dispatch(callingStatisticsActions.setFailed(CALLINGS_FAILED));
        expect(store.getState().reportAwards.byUserId).toEqual({});
    });
});

describe('цепочка без звонков (по умолчанию) — звонков не ждёт', () => {
    it('события пришли, звонки грузятся — награды посчитаны', () => {
        const store = makeStore(['call_done', 'presentation_done', 'ev_success_done']);
        store.dispatch(callingStatisticsActions.setLoading(true));
        loadEvents(store);

        expect(buildAwards).toHaveBeenCalledTimes(1);
        expect(store.getState().reportAwards.byUserId).toHaveProperty('1');
    });

    it('звонки не загрузились — награды по событиям остаются', () => {
        const store = makeStore(['call_done', 'presentation_done', 'ev_success_done']);
        loadEvents(store);
        store.dispatch(callingStatisticsActions.setFailed(CALLINGS_FAILED));

        expect(store.getState().reportAwards.byUserId).toHaveProperty('1');
    });
});
