import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { ensureReportData } from '../ensure-report-data.thunk';
import { getCallingStatistics } from '../calling-statistics-flow-thunk';
import { recalculateReportData } from '../recalculate-report-data.thunk';
import { getReportData } from '../report-flow-thunks';
import { selectCallingsSourceStatus } from '../report-source-status.selectors';
import { requestActiveReportData } from '../request-active-report-data.thunk';
import { retryFailedReportData } from '../retry-failed-report-data.thunk';
import {
    markSavedFilterApplied,
    REPORT_FLOW_POLL_INTERVAL_MS,
    resetReportFlowMemory,
} from '../report-queue.util';
import { makeReportFlowStore, READY, type TestStore } from './report-flow-fixtures';

/*
 * Сбой транспорта (5xx, таймаут, сеть — в том числе на POST поллинга,
 * например при перезапуске бэка во время выкладки) — НЕ ошибка расчёта:
 * - один автоматический повтор без forceRefresh, загрузка продолжается;
 * - поллинг одним сбоем не обрывается;
 * - только сбой повтора помечает ключ упавшим, и «Повторить» / «Применить»
 *   уходят без forceRefresh: иначе выбросили бы готовый кэш закрытых
 *   месяцев (180 дней) и поставили тяжёлый пересчёт по Битриксу.
 * Подменены только сетевые клиенты; таймеры — поддельные.
 */

interface RequestDto {
    forceRefresh?: boolean;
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

/** Thunk и всё, что он успел сделать без таймеров. */
const run = async (store: TestStore, thunk: FlowThunk) => {
    store.dispatch(thunk);
    await vi.advanceTimersByTimeAsync(0);
};

/** Подождать один интервал поллинга (там же — автоповтор после сбоя). */
const waitPollInterval = () =>
    vi.advanceTimersByTimeAsync(REPORT_FLOW_POLL_INTERVAL_MS);

const requestOf = (
    mock: typeof getReport,
    call: number,
): RequestDto | undefined => mock.mock.calls[call]?.[0] as RequestDto | undefined;

const BAD_GATEWAY = new Error('Request failed with status code 502');
const QUEUED = { status: 'queued' };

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

describe('сбой транспорта — один автоматический повтор без флага', () => {
    it('первый сбой — ключ не упавший, загрузка идёт; повтор через интервал без forceRefresh', async () => {
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        const store = makeReportFlowStore();
        await run(store, getReportData());

        expect(store.getState().report.failure).toBeNull();
        expect(store.getState().report.isLoading).toBe(true);

        await waitPollInterval();
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(requestOf(getReport, 1)?.forceRefresh).toBeUndefined();
        expect(store.getState().report.isFetched).toBe(true);
        expect(store.getState().report.isLoading).toBe(false);
    });

    it('сбой и повтора — ключ упавший с видом transport, дальше сам не повторяется', async () => {
        getReport.mockRejectedValue(BAD_GATEWAY);
        const store = makeReportFlowStore();
        await run(store, getReportData());
        await waitPollInterval();

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(store.getState().report.failure).toEqual({
            kind: 'transport',
            keepsData: false,
            forceRefresh: false,
        });

        await run(store, ensureReportData());
        await waitPollInterval();
        expect(getReport).toHaveBeenCalledTimes(2);
    });

    it('«Повторить» после сбоя транспорта — без forceRefresh (кэш закрытых месяцев цел)', async () => {
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        const store = makeReportFlowStore();
        await run(store, getReportData());
        await waitPollInterval();

        await run(store, retryFailedReportData());

        expect(getReport).toHaveBeenCalledTimes(3);
        expect(requestOf(getReport, 2)?.forceRefresh).toBeUndefined();
        expect(store.getState().report.failure).toBeNull();
    });

    it('«Применить» с тем же фильтром после сбоя транспорта — тоже без forceRefresh', async () => {
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        const store = makeReportFlowStore();
        await run(store, getReportData());
        await waitPollInterval();

        await run(store, requestActiveReportData());

        expect(requestOf(getReport, 2)?.forceRefresh).toBeUndefined();
    });

    it('автоповтор «Пересчитать» сохраняет forceRefresh: пересчёт не подменяется чтением кэша', async () => {
        const store = makeReportFlowStore();
        await run(store, getReportData());
        getReport.mockRejectedValueOnce(BAD_GATEWAY);

        await run(store, getReportData({ forceRefresh: true }));
        await waitPollInterval();

        expect(requestOf(getReport, 1)?.forceRefresh).toBe(true);
        expect(requestOf(getReport, 2)?.forceRefresh).toBe(true);
    });

    it('сбой при пересчёте загруженного ключа — данные того же периода остаются', async () => {
        getReport.mockResolvedValueOnce({
            status: 'ready',
            data: [{ user: { ID: '1' }, kpi: [] }],
        });
        const store = makeReportFlowStore();
        await run(store, getReportData());
        getReport.mockRejectedValue(BAD_GATEWAY);

        await run(store, getReportData({ forceRefresh: true }));
        await waitPollInterval();

        expect(store.getState().report.report).toHaveLength(1);
        expect(store.getState().report.failure).toEqual({
            kind: 'transport',
            keepsData: true,
            forceRefresh: true,
        });
    });
});

describe('поллинг не обрывается одним сбоем', () => {
    it('в очереди → POST поллинга упал → повтор → снова в очереди → готово', async () => {
        getReport
            .mockResolvedValueOnce(QUEUED)
            .mockRejectedValueOnce(BAD_GATEWAY)
            .mockResolvedValueOnce(QUEUED)
            .mockResolvedValueOnce(READY);
        const store = makeReportFlowStore();
        await run(store, getReportData());

        await waitPollInterval(); // поллинг: 502
        expect(store.getState().report.failure).toBeNull();
        expect(store.getState().report.isLoading).toBe(true);

        await waitPollInterval(); // автоповтор: снова в очереди
        await waitPollInterval(); // поллинг: готово

        expect(getReport).toHaveBeenCalledTimes(4);
        // Поллинг и его повтор — без forceRefresh.
        expect(requestOf(getReport, 1)?.forceRefresh).toBeUndefined();
        expect(requestOf(getReport, 2)?.forceRefresh).toBeUndefined();
        expect(store.getState().report.failure).toBeNull();
        expect(store.getState().report.isFetched).toBe(true);
    });

    it('сбоят подряд POST поллинга и его повтор — ключ упавший (transport)', async () => {
        getReport
            .mockResolvedValueOnce(QUEUED)
            .mockRejectedValue(BAD_GATEWAY);
        const store = makeReportFlowStore();
        await run(store, getReportData());
        await waitPollInterval();
        await waitPollInterval();

        expect(store.getState().report.failure?.kind).toBe('transport');
        expect(store.getState().report.isLoading).toBe(false);
    });
});

describe('сбой транспорта звонков', () => {
    it('первый сбой — повтор без флага, статистика не подменяется пустой; сбой повтора — transport', async () => {
        getStatistics.mockRejectedValue(BAD_GATEWAY);
        const store = makeReportFlowStore();
        await run(store, ensureReportData());

        expect(store.getState().callingStatistics.isLoading).toBe(true);
        expect(store.getState().callingStatistics.failure).toBeNull();

        await waitPollInterval();
        expect(getStatistics).toHaveBeenCalledTimes(2);
        expect(requestOf(getStatistics, 1)?.forceRefresh).toBeUndefined();
        expect(store.getState().callingStatistics.failure?.kind).toBe(
            'transport',
        );

        getStatistics.mockResolvedValue(READY);
        await run(store, retryFailedReportData());
        expect(requestOf(getStatistics, 2)?.forceRefresh).toBeUndefined();
        expect(store.getState().callingStatistics.failure).toBeNull();
    });
});

describe('упавший пересчёт — повтор тоже пересчитывает', () => {
    /** Загружен закрытый месяц, затем «Пересчитать»: POST и автоповтор — 502. */
    const failRecalculation = async (): Promise<TestStore> => {
        const store = makeReportFlowStore();
        await run(store, ensureReportData());
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        getReport.mockRejectedValueOnce(BAD_GATEWAY);
        getStatistics.mockRejectedValueOnce(BAD_GATEWAY);
        getStatistics.mockRejectedValueOnce(BAD_GATEWAY);
        await run(store, recalculateReportData());
        await waitPollInterval();
        return store;
    };

    it('«Пересчитать» → два сбоя транспорта → отметка помнит пересчёт', async () => {
        const store = await failRecalculation();

        expect(store.getState().report.failure).toEqual({
            kind: 'transport',
            keepsData: true,
            forceRefresh: true,
        });
        expect(store.getState().callingStatistics.failure?.forceRefresh).toBe(
            true,
        );
    });

    it('«Повторить» после этого уходит с forceRefresh — события и звонки (не прежний расчёт из кэша)', async () => {
        const store = await failRecalculation();
        await run(store, retryFailedReportData());

        expect(getReport).toHaveBeenCalledTimes(4);
        expect(requestOf(getReport, 3)?.forceRefresh).toBe(true);
        expect(getStatistics).toHaveBeenCalledTimes(4);
        expect(requestOf(getStatistics, 3)?.forceRefresh).toBe(true);
    });

    it('«Применить» с тем же фильтром после упавшего пересчёта — тоже с forceRefresh', async () => {
        const store = await failRecalculation();
        await run(store, requestActiveReportData());

        expect(requestOf(getReport, 3)?.forceRefresh).toBe(true);
    });

    it('упал POST поллинга пересчёта (запрос до бэка дошёл) — повтор без флага: подхватит идущий расчёт', async () => {
        const store = makeReportFlowStore();
        await run(store, getReportData());
        getReport
            .mockResolvedValueOnce(QUEUED)
            .mockRejectedValueOnce(BAD_GATEWAY)
            .mockRejectedValueOnce(BAD_GATEWAY);
        await run(store, getReportData({ forceRefresh: true }));
        await waitPollInterval();
        await waitPollInterval();

        expect(store.getState().report.failure).toMatchObject({
            kind: 'transport',
            forceRefresh: false,
        });
        await run(store, retryFailedReportData());
        expect(requestOf(getReport, 4)?.forceRefresh).toBeUndefined();
    });

    it('звонки: «Пересчитать» звонков упал на транспорте — «Повторить» с forceRefresh', async () => {
        const store = makeReportFlowStore();
        await run(store, getCallingStatistics());
        getStatistics.mockRejectedValueOnce(BAD_GATEWAY);
        getStatistics.mockRejectedValueOnce(BAD_GATEWAY);
        await run(store, getCallingStatistics({ forceRefresh: true }));
        await waitPollInterval();

        await run(store, retryFailedReportData());
        expect(requestOf(getStatistics, 3)?.forceRefresh).toBe(true);
    });
});

describe('первый в сессии запрос звонков упал — «не загрузились», а не вечная загрузка', () => {
    it('сбой транспорта и его повтора: ответа не было (isFetched false), статус — failed', async () => {
        getStatistics.mockRejectedValue(BAD_GATEWAY);
        const store = makeReportFlowStore();
        await run(store, ensureReportData());
        expect(selectCallingsSourceStatus(store.getState())).toBe('pending');

        await waitPollInterval();

        expect(store.getState().callingStatistics.isFetched).toBe(false);
        expect(selectCallingsSourceStatus(store.getState())).toBe('failed');
    });

    it('ошибка расчёта звонков при первой загрузке — тоже failed', async () => {
        getStatistics.mockResolvedValue({
            status: 'error',
            message: 'расчёт упал',
        });
        const store = makeReportFlowStore();
        await run(store, ensureReportData());

        expect(store.getState().callingStatistics.isFetched).toBe(false);
        expect(selectCallingsSourceStatus(store.getState())).toBe('failed');
    });
});
