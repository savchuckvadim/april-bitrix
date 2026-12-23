import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report/model/types/report/report-type';
import { getReportData } from '../report-flow-thunks';
import { ensureReportData } from '../ensure-report-data.thunk';
import { receiveReportPartial } from '../receive-report-partial.thunk';
import type { ReportPartialPayload } from '../report-partial.types';
import {
    isLoadedKey,
    markSavedFilterApplied,
    REPORT_FLOW_FAST_POLL_INTERVAL_MS,
    REPORT_FLOW_POLL_INTERVAL_MS,
    resetReportFlowMemory,
} from '../report-queue.util';
import { DEFAULT_KEY, makeReportFlowStore, type TestStore } from './report-flow-fixtures';

/*
 * Отчёт по частям (progressive) на настоящих thunk'ах: подменены только
 * сетевые клиенты, таймеры — поддельные. Промежуточный ответ показывается
 * сразу (с пометкой предварительных цифр), опрос идёт дальше и гаснет
 * только на итоге (П19 ревью); итог снимает пометку.
 */

interface RequestDto {
    progressive?: boolean;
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
vi.mock('@/modules/app/lib/helper/logClient', () => ({ logClient: vi.fn() }));

type FlowThunk = (dispatch: AppDispatch, getState: () => RootState) => void;

const run = async (store: TestStore, thunk: FlowThunk) => {
    store.dispatch(thunk);
    await vi.advanceTimersByTimeAsync(0);
};

const requestOf = (call: number): RequestDto | undefined =>
    getReport.mock.calls[call]?.[0] as RequestDto | undefined;

const AS_OF = '2026-11-20T06:31:00.000Z';
const PARTIAL_AT = '2026-11-20T06:40:00.000Z';
const FINAL_AT = '2026-11-20T06:41:00.000Z';

const action = (innerCode: string, name: string) => ({ innerCode, name });
const row = (id: number, calls: number, overdue: number) => ({
    user: { ID: String(id) },
    userName: `Имя${id}`,
    kpi: [
        { action: action('call_done', 'Звонок'), count: calls },
        { action: action('tasks_overdue', 'Просрочено (задачи)'), count: overdue },
    ],
});

/** Промежуточный ответ: цифры хранилища на 09:31, задачи ещё считаются (0-заглушка). */
const PARTIAL = {
    status: 'partial',
    requestKey: DEFAULT_KEY,
    data: [row(1, 5, 0), row(2, 7, 0)],
    generatedAt: PARTIAL_AT,
    closedPeriod: false,
    dataAsOf: AS_OF,
    pending: ['tasks_overdue'],
};
const READY = {
    status: 'ready',
    requestKey: DEFAULT_KEY,
    data: [row(1, 6, 2), row(2, 8, 0)],
    generatedAt: FINAL_AT,
    closedPeriod: false,
};
const QUEUED = { status: 'queued', requestKey: DEFAULT_KEY };

beforeEach(() => {
    vi.useFakeTimers();
    resetReportFlowMemory();
    markSavedFilterApplied();
    getReport.mockReset();
    getStatistics.mockReset();
    getStatistics.mockResolvedValue({ status: 'ready', data: [] });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    resetReportFlowMemory();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('запрос отчёта по частям', () => {
    it('запрос и опрос уходят с progressive: true', async () => {
        getReport.mockResolvedValueOnce(QUEUED).mockResolvedValueOnce(READY);
        const store = makeReportFlowStore();
        await run(store, getReportData());
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(requestOf(0)?.progressive).toBe(true);
        expect(requestOf(1)?.progressive).toBe(true);
    });

    it('«в очереди» — сервер ответил: заставка больше не нужна, цифр ещё нет', async () => {
        getReport.mockResolvedValueOnce(QUEUED);
        const store = makeReportFlowStore();
        expect(store.getState().report.isAnswered).toBe(false);

        await run(store, getReportData());

        const { report } = store.getState();
        expect(report.isAnswered).toBe(true);
        expect(report.isLoading).toBe(true);
        expect(report.isFetched).toBe(false);
    });
});

describe('промежуточный ответ — показ и ожидание итога', () => {
    it('partial: цифры на экране с пометкой, загрузка закончена; опрос идёт до итога и гаснет на нём', async () => {
        getReport
            .mockResolvedValueOnce(PARTIAL)
            .mockResolvedValueOnce(PARTIAL)
            .mockResolvedValueOnce(READY);
        const store = makeReportFlowStore();
        await run(store, getReportData());

        let { report } = store.getState();
        expect(report.report).toEqual(PARTIAL.data);
        expect(report.provisional).toEqual({
            dataAsOf: AS_OF,
            pending: ['tasks_overdue'],
            generatedAt: PARTIAL_AT,
        });
        // «Рассчитано…» не о предварительных цифрах: сведений о расчёте нет.
        expect(report.calculation).toBeNull();
        expect(report.isLoading).toBe(false);
        expect(report.isAnswered).toBe(true);
        expect(isLoadedKey('report', DEFAULT_KEY)).toBe(true);

        // Опрос не погас: второй POST через 2 с — те же цифры, не перерисовка.
        const shownRows = report.report;
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(store.getState().report.report).toBe(shownRows);

        // Итог: цифры заменены, пометки нет, сведения о расчёте есть.
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);
        expect(getReport).toHaveBeenCalledTimes(3);
        report = store.getState().report;
        expect(report.report).toEqual(READY.data);
        expect(report.provisional).toBeNull();
        expect(report.calculation).toEqual({
            generatedAt: FINAL_AT,
            closedPeriod: false,
        });

        // На итоге опрос гаснет.
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_POLL_INTERVAL_MS * 3);
        expect(getReport).toHaveBeenCalledTimes(3);
    });

    it('запрос «по необходимости» во время partial не дублирует и не стирает цифры', async () => {
        getReport.mockResolvedValueOnce(PARTIAL).mockReturnValue(
            new Promise(() => undefined),
        );
        const store = makeReportFlowStore();
        await run(store, getReportData());

        await run(store, ensureReportData());

        expect(getReport).toHaveBeenCalledTimes(1);
        expect(store.getState().report.report).toEqual(PARTIAL.data);
    });

    it('«Применить» с тем же фильтром во время partial — те же цифры остаются, загрузка заканчивается', async () => {
        getReport.mockResolvedValueOnce(PARTIAL).mockResolvedValueOnce(PARTIAL);
        const store = makeReportFlowStore();
        await run(store, getReportData());

        await run(store, getReportData());

        const { report } = store.getState();
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(report.report).toEqual(PARTIAL.data);
        expect(report.isLoading).toBe(false);
        expect(report.provisional?.generatedAt).toBe(PARTIAL_AT);
    });

    it('«Применить» после partial по WS: ответ опроса с более ранним временем записи — цифры на экране, загрузка заканчивается', async () => {
        // Сервер до правки ставил в WS время отправки — оно позже времени
        // записи конверта, которое отдаёт POST.
        const wsAt = '2026-11-20T06:40:00.300Z';
        getReport.mockResolvedValueOnce(QUEUED).mockResolvedValueOnce(PARTIAL);
        const store = makeReportFlowStore();
        await run(store, getReportData());
        const awaiting = store.dispatch(
            receiveReportPartial({
                ...PARTIAL,
                generatedAt: wsAt,
            } as unknown as ReportPartialPayload),
        );
        expect(awaiting).toBe(true);
        expect(store.getState().report.provisional?.generatedAt).toBe(wsAt);

        await run(store, getReportData());

        const { report } = store.getState();
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(report.isLoading).toBe(false);
        expect(report.report).toEqual(PARTIAL.data);
        // На экране осталось свежее (WS), более ранний ответ его не заменил.
        expect(report.provisional?.generatedAt).toBe(wsAt);
    });

    it('опоздавший partial (итог уже показан) — итог не перетирается, опрос не ставится', async () => {
        getReport.mockResolvedValueOnce(READY).mockResolvedValueOnce(PARTIAL);
        const store = makeReportFlowStore();
        await run(store, getReportData());

        // Ответ опроса, ушедшего до итога, пришёл после него.
        await run(store, getReportData({ poll: true, expectedKey: DEFAULT_KEY }));

        const { report } = store.getState();
        expect(report.report).toEqual(READY.data);
        expect(report.provisional).toBeNull();
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_POLL_INTERVAL_MS * 3);
        expect(getReport).toHaveBeenCalledTimes(2);
    });

    it('«Пересчитать» показанного итога: цифры нового расчёта (позже итога) показываются', async () => {
        const recount = {
            ...PARTIAL,
            generatedAt: '2026-11-20T06:50:00.000Z',
        };
        getReport
            .mockResolvedValueOnce(READY)
            .mockResolvedValueOnce(QUEUED)
            .mockResolvedValueOnce(recount);
        const store = makeReportFlowStore();
        await run(store, getReportData());
        await run(store, getReportData({ forceRefresh: true }));
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);

        const { report } = store.getState();
        expect(requestOf(1)?.forceRefresh).toBe(true);
        expect(report.provisional?.generatedAt).toBe(recount.generatedAt);
        expect(report.isLoading).toBe(false);
    });

    it('итог не удался после partial — цифры остаются с пометкой, ошибка видна (keepsData)', async () => {
        getReport
            .mockResolvedValueOnce(PARTIAL)
            .mockResolvedValueOnce({ status: 'error', message: 'расчёт упал' });
        const store = makeReportFlowStore();
        await run(store, getReportData());
        await vi.advanceTimersByTimeAsync(REPORT_FLOW_FAST_POLL_INTERVAL_MS);

        const { report } = store.getState();
        expect(report.report).toEqual(PARTIAL.data);
        expect(report.provisional).not.toBeNull();
        expect(report.failure).toMatchObject({
            kind: 'calculation',
            keepsData: true,
        });
    });

    it('новый период во время partial — пометка и цифры прежнего ключа снимаются', async () => {
        getReport.mockResolvedValueOnce(PARTIAL).mockReturnValue(
            new Promise(() => undefined),
        );
        const store = makeReportFlowStore();
        await run(store, getReportData());

        store.dispatch(
            reportActions.setPeriod({
                mode: EReportDateMode.RANGE,
                [ReportDateType.FROM]: '2026-10-01',
                [ReportDateType.TO]: '2026-10-31',
            }),
        );
        await run(store, getReportData());

        const { report } = store.getState();
        expect(report.report).toEqual([]);
        expect(report.provisional).toBeNull();
        expect(report.isLoading).toBe(true);
    });
});
