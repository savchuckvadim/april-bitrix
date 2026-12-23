import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report/model/types/report/report-type';
import { getReportData } from '../../report-flow-thunks';
import {
    markSavedFilterApplied,
    REPORT_FLOW_FAST_POLL_INTERVAL_MS,
    REPORT_FLOW_POLL_INTERVAL_MS,
    resetReportFlowMemory,
} from '../../report-queue.util';
import {
    makeReportFlowStore,
    type TestStore,
} from '../../__tests__/report-flow-fixtures';
import {
    REPORT_QUEUE_WS_EVENTS,
    startReportQueueWsListener,
} from '../report-queue-ws.listener';

/*
 * WS kpi-report:partial — предварительные цифры отчёта по частям: тело как у
 * kpi-report:done плюс dataAsOf и pending. Показываются сразу, опрос не
 * гасится (гасит только итог — П19 ревью); итог снимает пометку. Подменены
 * сетевые клиенты и сокет; таймеры — поддельные. Обработчики WS
 * подписываются один раз на модуль — стор общий на все тесты файла, у
 * каждого теста свой период (свой ключ запроса).
 */

const { getReport, handlers } = vi.hoisted(() => ({
    getReport: vi.fn<(dto: unknown) => Promise<unknown>>(),
    handlers: new Map<string, (payload: unknown) => void>(),
}));

vi.mock('@/modules/app/model/ws-client', () => ({
    getWSClient: () => ({
        socket: { connected: true, once: () => undefined, id: 'socket-1' },
        on: (event: string, handler: (payload: unknown) => void) => {
            handlers.set(event, handler);
        },
    }),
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
            getStatistics = vi.fn();
        },
    }),
);
vi.mock('@/modules/app/lib/helper/logClient', () => ({ logClient: vi.fn() }));

type FlowThunk = (dispatch: AppDispatch, getState: () => RootState) => void;

const run = async (store: TestStore, thunk: FlowThunk) => {
    store.dispatch(thunk);
    await vi.advanceTimersByTimeAsync(0);
};

const emit = (event: string, payload: unknown) => {
    const handler = handlers.get(event);
    if (!handler) throw new Error(`обработчик ${event} не подписан`);
    handler(payload);
};

const row = (calls: number) => ({
    user: { ID: '1' },
    userName: 'Имя1',
    kpi: [{ action: { innerCode: 'call_done', name: 'Звонок' }, count: calls }],
});

const PARTIAL_AT = '2026-11-20T06:40:00.000Z';
const FINAL_AT = '2026-11-20T06:41:00.000Z';

const partial = (requestKey: string, generatedAt = PARTIAL_AT) => ({
    requestKey,
    status: 'partial',
    data: [row(5)],
    generatedAt,
    closedPeriod: false,
    dataAsOf: '2026-11-20T06:31:00.000Z',
    pending: [],
});

const done = (requestKey: string) => ({
    requestKey,
    data: [row(6)],
    generatedAt: FINAL_AT,
});

let store: TestStore;

/** Стор и обработчики WS — один раз на файл. */
beforeAll(async () => {
    vi.useFakeTimers();
    store = makeReportFlowStore({ startListeners: startReportQueueWsListener });
    await vi.advanceTimersByTimeAsync(0);
    vi.useRealTimers();
});

/**
 * Свой период теста (месяц 2026 года): запрос событий ушёл и ответил «в
 * очереди». Возвращает ключ запроса.
 */
const queuedKey = async (month: string): Promise<string> => {
    store.dispatch(
        reportActions.setPeriod({
            mode: EReportDateMode.RANGE,
            [ReportDateType.FROM]: `2026-${month}-01`,
            [ReportDateType.TO]: `2026-${month}-20`,
        }),
    );
    getReport.mockResolvedValueOnce({ status: 'queued' });
    await run(store, getReportData());
    return `2026-${month}-01|2026-${month}-20|1_2`;
};

beforeEach(() => {
    vi.useFakeTimers();
    resetReportFlowMemory();
    markSavedFilterApplied();
    getReport.mockReset();
    getReport.mockReturnValue(new Promise(() => undefined));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    resetReportFlowMemory();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('WS kpi-report:partial', () => {
    it('текущий ключ: цифры показаны с пометкой, опрос не погас — итог опросом снимает пометку', async () => {
        const key = await queuedKey('01');
        emit(REPORT_QUEUE_WS_EVENTS.REPORT_PARTIAL, partial(key));

        let { report } = store.getState();
        expect(report.report).toEqual([row(5)]);
        expect(report.provisional?.generatedAt).toBe(PARTIAL_AT);
        expect(report.isLoading).toBe(false);

        getReport.mockResolvedValueOnce({
            status: 'ready',
            data: [row(6)],
            generatedAt: FINAL_AT,
        });
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);

        report = store.getState().report;
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(report.report).toEqual([row(6)]);
        expect(report.provisional).toBeNull();
    });

    it('итог по WS после partial — пометка снята, опрос погас', async () => {
        const key = await queuedKey('02');
        emit(REPORT_QUEUE_WS_EVENTS.REPORT_PARTIAL, partial(key));
        emit(REPORT_QUEUE_WS_EVENTS.REPORT_DONE, done(key));

        expect(store.getState().report.provisional).toBeNull();
        expect(store.getState().report.report).toEqual([row(6)]);
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_POLL_INTERVAL_MS * 3);
        expect(getReport).toHaveBeenCalledTimes(1);
    });

    it('partial старше показанного итога — не показывается, опрос не ставится', async () => {
        const key = await queuedKey('03');
        emit(REPORT_QUEUE_WS_EVENTS.REPORT_DONE, done(key));
        emit(REPORT_QUEUE_WS_EVENTS.REPORT_PARTIAL, partial(key));

        expect(store.getState().report.report).toEqual([row(6)]);
        expect(store.getState().report.provisional).toBeNull();
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_POLL_INTERVAL_MS * 3);
        expect(getReport).toHaveBeenCalledTimes(1);
    });

    it('partial чужого (устаревшего) ключа — отброшен', async () => {
        await queuedKey('04');
        emit(
            REPORT_QUEUE_WS_EVENTS.REPORT_PARTIAL,
            partial('2026-10-01|2026-10-31|1_2'),
        );

        expect(store.getState().report.report).toEqual([]);
        expect(store.getState().report.provisional).toBeNull();
    });
});
