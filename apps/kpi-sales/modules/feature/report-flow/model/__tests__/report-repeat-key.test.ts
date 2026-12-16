import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report/model/types/report/report-type';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { reportTypeActions } from '@/modules/feature/report-widget-type/model/ReportTypeSlice';
import { QUICK_PERIOD_REQUEST_DELAY_MS } from '../../lib/quick-period.consts';
import { ensureReportData } from '../ensure-report-data.thunk';
import { shiftReportPeriod } from '../quick-period.thunk';
import { getCallingStatistics } from '../calling-statistics-flow-thunk';
import { getReportData } from '../report-flow-thunks';
import {
    markSavedFilterApplied,
    REPORT_FLOW_POLL_INTERVAL_MS,
    resetReportFlowMemory,
} from '../report-queue.util';
import { makeReportFlowStore, READY, type TestStore } from './report-flow-fixtures';

/*
 * Повтор по таймеру (автоповтор после сбоя транспорта, поллинг) — только по
 * своему ключу. Раньше он пересчитывал ключ из текущего периода: в окне
 * ~400 мс после стрелок или после «Применить» на вкладке без нужд
 * («Дайджест», «AI», «Финансы») уходил POST по ДРУГОМУ периоду с
 * forceRefresh упавшего запроса — принудительный пересчёт закрытого месяца,
 * который никто не просил (бэк выбрасывал его кэш на 180 дней).
 */

interface RequestDto {
    forceRefresh?: boolean;
    filters: { dateFrom: string };
}

const { getReport, getStatistics } = vi.hoisted(() => ({
    getReport: vi.fn<(dto: unknown) => Promise<unknown>>(),
    getStatistics: vi.fn<(dto: unknown) => Promise<unknown>>(),
}));

vi.mock('@/modules/entities/report/lib/api/report-helper', () => ({
    ReportHelper: class {
        getReport = getReport;
    },
}));
vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        save = vi.fn();
        getSaved = vi.fn();
    },
}));
vi.mock(
    '@/modules/entities/calling-statistics/lib/api/calling-statistics-helper',
    () => ({
        CallingStatisticsHelper: class {
            getStatistics = getStatistics;
        },
    }),
);
vi.mock('@/modules/app/lib/helper/logClient', () => ({
    logClient: vi.fn(),
}));

type FlowThunk = (dispatch: AppDispatch, getState: () => RootState) => void;

const run = async (store: TestStore, thunk: FlowThunk) => {
    store.dispatch(thunk);
    await vi.advanceTimersByTimeAsync(0);
};

const advance = (ms: number) => vi.advanceTimersByTimeAsync(ms);

const requestOf = (call: number): RequestDto | undefined =>
    getReport.mock.calls[call]?.[0] as RequestDto | undefined;

const BAD_GATEWAY = new Error('Request failed with status code 502');
/** Период фикстуры (1–20 ноября) в формате запроса. */
const NOVEMBER_FROM = '01.11.2026';
/** Тот же диапазон, сдвинутый стрелкой назад: 12–31 октября. */
const OCTOBER_FROM = '12.10.2026';

/** Загружен ноябрь, «Пересчитать» событий упал на транспорте (повтор через 7 с). */
const failRecalculation = async (tab = EReportType.All): Promise<TestStore> => {
    const store = makeReportFlowStore({ tab });
    await run(store, getReportData());
    getReport.mockRejectedValueOnce(BAD_GATEWAY);
    await run(store, getReportData({ forceRefresh: true }));
    return store;
};

beforeEach(() => {
    vi.useFakeTimers();
    resetReportFlowMemory();
    markSavedFilterApplied();
    getReport.mockReset();
    getStatistics.mockReset();
    getReport.mockResolvedValue(READY);
    getStatistics.mockResolvedValue(READY);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    resetReportFlowMemory();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('автоповтор после сбоя транспорта — только по своему ключу', () => {
    it('сбой у запроса с forceRefresh → стрелка в окне до таймера → таймер: от повтора POST не уходит, остаётся обычный запрос стрелок', async () => {
        const store = await failRecalculation();
        expect(getReport).toHaveBeenCalledTimes(2);

        await advance(REPORT_FLOW_POLL_INTERVAL_MS - 200);
        store.dispatch(shiftReportPeriod(-1));
        // Таймер автоповтора срабатывает в окне стрелок.
        await advance(200);
        expect(getReport).toHaveBeenCalledTimes(2);

        // Окно закрылось — ушёл запрос стрелок по новому периоду, без флага.
        await advance(QUICK_PERIOD_REQUEST_DELAY_MS);
        expect(getReport).toHaveBeenCalledTimes(3);
        expect(requestOf(2)?.filters.dateFrom).toBe(OCTOBER_FROM);
        expect(requestOf(2)?.forceRefresh).toBeUndefined();

        // Больше ничего: ни по старому периоду, ни повторно по новому.
        await advance(REPORT_FLOW_POLL_INTERVAL_MS * 2);
        expect(getReport).toHaveBeenCalledTimes(3);
        expect(
            getReport.mock.calls.filter(
                call => (call[0] as RequestDto).forceRefresh === true,
            ),
        ).toHaveLength(1);
    });

    it('упавший пересчёт, стрелка туда и обратно в окне: после окна по тому же периоду ровно один запрос, и он с forceRefresh', async () => {
        const store = await failRecalculation();

        await advance(REPORT_FLOW_POLL_INTERVAL_MS - 200);
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(shiftReportPeriod(1));
        // Автоповтор срабатывает в окне — откладывается до его конца.
        await advance(200);
        expect(getReport).toHaveBeenCalledTimes(2);

        await advance(QUICK_PERIOD_REQUEST_DELAY_MS);
        expect(getReport).toHaveBeenCalledTimes(3);
        expect(requestOf(2)?.filters.dateFrom).toBe(NOVEMBER_FROM);
        expect(requestOf(2)?.forceRefresh).toBe(true);

        await advance(REPORT_FLOW_POLL_INTERVAL_MS * 2);
        expect(getReport).toHaveBeenCalledTimes(3);
    });

    it('упавшая обычная загрузка, стрелка туда и обратно в окне: повтор брошен, запрос стрелок по тому же периоду уходит (не гасится как дубль), без флага', async () => {
        const store = makeReportFlowStore();
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        await run(store, getReportData());

        await advance(REPORT_FLOW_POLL_INTERVAL_MS - 200);
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(shiftReportPeriod(1));
        await advance(200);
        expect(getReport).toHaveBeenCalledTimes(1);

        await advance(QUICK_PERIOD_REQUEST_DELAY_MS);
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(requestOf(1)?.filters.dateFrom).toBe(NOVEMBER_FROM);
        expect(requestOf(1)?.forceRefresh).toBeUndefined();
    });

    it('звонки: упавший пересчёт, стрелка туда и обратно в окне — после окна один запрос звонков с forceRefresh', async () => {
        const store = makeReportFlowStore();
        await run(store, getCallingStatistics());
        getStatistics.mockRejectedValueOnce(BAD_GATEWAY);
        await run(store, getCallingStatistics({ forceRefresh: true }));

        await advance(REPORT_FLOW_POLL_INTERVAL_MS - 200);
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(shiftReportPeriod(1));
        await advance(200);
        expect(getStatistics).toHaveBeenCalledTimes(2);

        await advance(QUICK_PERIOD_REQUEST_DELAY_MS);
        expect(getStatistics).toHaveBeenCalledTimes(3);
        const last = getStatistics.mock.calls[2]?.[0] as RequestDto | undefined;
        expect(last?.forceRefresh).toBe(true);
    });

    it('«Применить» на вкладке без нужд («AI»): повтор по таймеру не уходит, новый период позже запрашивается обычным запросом', async () => {
        const store = await failRecalculation(EReportType.AI);
        // «Применить» на AI: фильтр сменился, запросов событий нет.
        store.dispatch(
            reportActions.setPeriod({
                mode: EReportDateMode.RANGE,
                [ReportDateType.FROM]: '2026-10-01',
                [ReportDateType.TO]: '2026-10-31',
            }),
        );

        await advance(REPORT_FLOW_POLL_INTERVAL_MS);
        expect(getReport).toHaveBeenCalledTimes(2);

        store.dispatch(reportTypeActions.setCurrentReportType(EReportType.All));
        await run(store, ensureReportData());
        expect(getReport).toHaveBeenCalledTimes(3);
        expect(requestOf(2)?.filters.dateFrom).toBe('01.10.2026');
        expect(requestOf(2)?.forceRefresh).toBeUndefined();
    });

    it('фильтр тот же — повтор уходит, с forceRefresh упавшего пересчёта', async () => {
        await failRecalculation();
        await advance(REPORT_FLOW_POLL_INTERVAL_MS);

        expect(getReport).toHaveBeenCalledTimes(3);
        expect(requestOf(2)?.filters.dateFrom).toBe(NOVEMBER_FROM);
        expect(requestOf(2)?.forceRefresh).toBe(true);
    });
});

describe('поллинг — только по своему ключу', () => {
    it('фильтр сменился без запроса (вкладка без нужд) — POST поллинга по новому периоду не уходит', async () => {
        getReport.mockResolvedValueOnce({ status: 'queued' });
        const store = makeReportFlowStore({ tab: EReportType.AI });
        await run(store, getReportData());
        store.dispatch(
            reportActions.setPeriod({
                mode: EReportDateMode.RANGE,
                [ReportDateType.FROM]: '2026-10-01',
                [ReportDateType.TO]: '2026-10-31',
            }),
        );

        await advance(REPORT_FLOW_POLL_INTERVAL_MS);
        expect(getReport).toHaveBeenCalledTimes(1);
    });

    it('фильтр тот же — поллинг идёт как раньше', async () => {
        getReport.mockResolvedValueOnce({ status: 'queued' });
        const store = makeReportFlowStore();
        await run(store, getReportData());

        await advance(REPORT_FLOW_POLL_INTERVAL_MS);
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(store.getState().report.isFetched).toBe(true);
    });
});
