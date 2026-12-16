import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import {
    conversionsActions,
    conversionsReducer,
} from '@/modules/feature/report-conversions/model/conversions-slice';
import { portalViewReducer } from '@/modules/feature/portal-view/model/portal-view-slice';
import { getCallingStatistics } from '@/modules/feature/report-flow/model/calling-statistics-flow-thunk';
import {
    REPORT_FLOW_POLL_INTERVAL_MS,
    resetReportFlowMemory,
} from '@/modules/feature/report-flow/model/report-queue.util';
import { makeReportFlowStore } from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
import { reportAwardsReducer } from '../../report-awards-slice';
import { startReportAwardsListener } from '../awards.listener';

/*
 * Сбой транспорта на запросе статистики звонков (502 при перезапуске бэка,
 * таймаут, обрыв сети — и на POST поллинга): на настоящем thunk'е и
 * слушателе наград. Раньше перед отметкой ошибки звонки на миг выглядели
 * «готовыми и пустыми» (setFetched(null)), и награды считались по пустым
 * звонкам, а следующая отметка ошибки их не сбрасывала.
 */

const { getStatistics, buildAwards } = vi.hoisted(() => ({
    getStatistics: vi.fn<(dto: unknown) => Promise<unknown>>(),
    buildAwards: vi.fn(() => ({
        1: { zone: { stepLabel: 'A → B', percent: 10 } },
    })),
}));

vi.mock(
    '@/modules/entities/calling-statistics/lib/api/calling-statistics-helper',
    () => ({
        CallingStatisticsHelper: class {
            getStatistics = getStatistics;
        },
    }),
);
vi.mock('@/modules/entities/report/lib/api/report-helper', () => ({
    ReportHelper: class {
        getReport = vi.fn();
    },
}));
vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        save = vi.fn();
        getSaved = vi.fn();
    },
}));
vi.mock('@/modules/app/lib/helper/logClient', () => ({
    logClient: vi.fn(),
}));
vi.mock('../../../lib/build-awards.util', () => ({ buildAwards }));

/** Цепочка со звонковым бакетом «> 30 сек»: наградам нужны звонки. */
const CHAIN_WITH_CALLS = ['30', 'presentation_done', 'ev_success_done'];

const REPORT = [
    { user: { ID: '1' }, userName: 'Иванов', kpi: [] },
] as unknown as ReportData[];

const makeStore = () => {
    const store = makeReportFlowStore({
        reducers: {
            conversions: conversionsReducer,
            portalView: portalViewReducer,
            reportAwards: reportAwardsReducer,
        },
        startListeners: startReportAwardsListener,
    });
    store.dispatch(
        conversionsActions.setWidgetConfig({
            scope: 'merged',
            patch: { codes: CHAIN_WITH_CALLS },
        }),
    );
    store.dispatch(
        reportActions.setFetchedReport({
            report: REPORT,
            dateFieldId: '',
            actionFieldId: '',
        }),
    );
    return store;
};

beforeEach(() => {
    vi.useFakeTimers();
    resetReportFlowMemory();
    getStatistics.mockReset();
    buildAwards.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    resetReportFlowMemory();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('награды при сбое транспорта звонков', () => {
    it('POST и его автоповтор упали — награды по пустым звонкам не считались', async () => {
        getStatistics.mockRejectedValue(new Error('502'));
        const store = makeStore();

        store.dispatch(getCallingStatistics());
        await vi.advanceTimersByTimeAsync(0);
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_POLL_INTERVAL_MS);

        expect(getStatistics).toHaveBeenCalledTimes(2);
        expect(store.getState().callingStatistics.failure?.kind).toBe(
            'transport',
        );
        expect(buildAwards).not.toHaveBeenCalled();
        expect(store.getState().reportAwards.byUserId).toEqual({});
    });

    it('первый сбой — статистика не подменяется пустой: награды ждут автоповтор', async () => {
        getStatistics.mockRejectedValueOnce(new Error('502'));
        getStatistics.mockReturnValueOnce(new Promise(() => undefined));
        const store = makeStore();

        store.dispatch(getCallingStatistics());
        await vi.advanceTimersByTimeAsync(0);

        expect(store.getState().callingStatistics.isLoading).toBe(true);
        expect(store.getState().callingStatistics.items).toBeNull();
        expect(buildAwards).not.toHaveBeenCalled();
    });
});
