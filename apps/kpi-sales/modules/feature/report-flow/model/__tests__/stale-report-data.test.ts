import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { departmentActions } from '@/modules/entities/department/model/department-slice';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report/model/types/report/report-type';
import { getCallingStatistics } from '../calling-statistics-flow-thunk';
import { ensureReportData } from '../ensure-report-data.thunk';
import { recalculateReportData } from '../recalculate-report-data.thunk';
import { getReportData } from '../report-flow-thunks';
import {
    isLoadedKey,
    markSavedFilterApplied,
    resetReportFlowMemory,
} from '../report-queue.util';
import {
    DEFAULT_KEY,
    flush,
    makeReportFlowStore,
    USERS,
    type Envelope,
    type TestStore,
} from './report-flow-fixtures';

/*
 * Запрос нового ключа (период, сотрудники) сразу очищает строки и сведения
 * о расчёте прежнего: до ответа их никто не покажет под новой шапкой
 * (прод, 15.12: «Месяц» после «Недели» показал шапку и планы ноября, а
 * факты — недели). Тот же, уже загруженный ключ («Пересчитать», повторное
 * «Применить») данные сохраняет. Сетевые клиенты подменены.
 */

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

const GENERATED_AT = '2026-11-21T03:00:00.000Z';
const CALCULATION = { generatedAt: GENERATED_AT, closedPeriod: true };

/** Строка отчёта по событиям: одно действие — оно же список действий. */
const reportRow = (id: number) => ({
    user: { ID: String(id) },
    userName: `Имя${id}`,
    kpi: [{ action: { innerCode: 'call_done', name: 'Звонок' }, count: id }],
});
const callingRow = (id: number) => ({ user: { ID: String(id) }, callings: [] });

const REPORT_READY: Envelope = {
    status: 'ready',
    data: [reportRow(1), reportRow(2)],
    ...CALCULATION,
};
const CALLINGS_READY: Envelope = {
    status: 'ready',
    data: [callingRow(1)],
    ...CALCULATION,
};

/** Ответ, который ещё не пришёл: расчёт идёт. */
const pending = () => new Promise<unknown>(() => undefined);

/** Исходный ключ (1–20 ноября, сотрудники 1 и 2) загружен с данными. */
const loadInitial = async (): Promise<TestStore> => {
    getReport.mockResolvedValueOnce(REPORT_READY);
    getStatistics.mockResolvedValueOnce(CALLINGS_READY);
    const store = makeReportFlowStore();
    store.dispatch(getReportData());
    store.dispatch(getCallingStatistics());
    await flush();
    return store;
};

const setPeriod = (store: TestStore, from: string, to: string) =>
    store.dispatch(
        reportActions.setPeriod({
            mode: EReportDateMode.RANGE,
            [ReportDateType.FROM]: from,
            [ReportDateType.TO]: to,
        }),
    );

/** Весь ноябрь — новый ключ относительно исходного. */
const setMonth = (store: TestStore) =>
    setPeriod(store, '2026-11-01', '2026-11-30');
/** Возврат к исходному периоду. */
const setInitialPeriod = (store: TestStore) =>
    setPeriod(store, '2026-11-01', '2026-11-20');

beforeEach(() => {
    resetReportFlowMemory();
    getReport.mockReset();
    getStatistics.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    resetReportFlowMemory();
    vi.restoreAllMocks();
});

describe('события: запрос нового ключа очищает данные', () => {
    it('исходный ключ загружен: строки, расчёт и действия на месте', async () => {
        const report = (await loadInitial()).getState().report;
        expect(report.report).toHaveLength(2);
        expect(report.calculation).toEqual(CALCULATION);
        expect(report.actions.items).toHaveLength(1);
    });

    it('смена периода: строки и сведения о расчёте очищены сразу, до ответа', async () => {
        const store = await loadInitial();
        const actionsBefore = store.getState().report.actions;
        getReport.mockReturnValueOnce(pending());
        setMonth(store);
        store.dispatch(getReportData());

        const report = store.getState().report;
        expect(report.report).toEqual([]);
        expect(report.calculation).toBeNull();
        expect(report.isLoading).toBe(true);
        // «Ответ был» и выбор действий переживают перезапрос.
        expect(report.isFetched).toBe(true);
        expect(report.actions).toBe(actionsBefore);
    });

    it('смена сотрудников — то же', async () => {
        const store = await loadInitial();
        getReport.mockReturnValueOnce(pending());
        store.dispatch(departmentActions.setDepartmentCurrent([USERS[2]!]));
        store.dispatch(getReportData());

        expect(store.getState().report.report).toEqual([]);
        expect(store.getState().report.calculation).toBeNull();
    });

    it('ответ по новому ключу записывает его данные', async () => {
        const store = await loadInitial();
        getReport.mockResolvedValueOnce({
            status: 'ready',
            data: [reportRow(3)],
        } satisfies Envelope);
        setMonth(store);
        store.dispatch(getReportData());
        await flush();

        expect(
            store.getState().report.report.map(row => row.user.ID),
        ).toEqual(['3']);
    });

    it('«Пересчитать» тот же ключ: строки и расчёт остаются, пока идёт пересчёт', async () => {
        const store = await loadInitial();
        getReport.mockReturnValueOnce(pending());
        getStatistics.mockReturnValueOnce(pending());
        store.dispatch(recalculateReportData());

        const report = store.getState().report;
        expect(report.isLoading).toBe(true);
        expect(report.report).toHaveLength(2);
        expect(report.calculation).toEqual(CALCULATION);
    });

    it('повторное «Применить» с тем же ключом данные не очищает', async () => {
        const store = await loadInitial();
        getReport.mockReturnValueOnce(pending());
        store.dispatch(getReportData());

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(store.getState().report.report).toHaveLength(2);
        expect(store.getState().report.calculation).toEqual(CALCULATION);
    });

    it('возврат на ранее загруженный ключ до ответа по новому — запрашивается заново', async () => {
        const store = await loadInitial();
        markSavedFilterApplied();
        getReport.mockReturnValueOnce(pending());
        getStatistics.mockReturnValueOnce(pending());
        setMonth(store);
        store.dispatch(ensureReportData());

        // Данные исходного ключа очищены — и отметка «загружено» снята.
        expect(isLoadedKey('report', DEFAULT_KEY)).toBe(false);

        getReport.mockResolvedValueOnce(REPORT_READY);
        getStatistics.mockResolvedValueOnce(CALLINGS_READY);
        setInitialPeriod(store);
        store.dispatch(ensureReportData());
        expect(getReport).toHaveBeenCalledTimes(3);
        expect(store.getState().report.report).toEqual([]);

        await flush();
        expect(store.getState().report.report).toHaveLength(2);
        expect(isLoadedKey('report', DEFAULT_KEY)).toBe(true);
    });
});

describe('звонки: запрос нового ключа очищает данные', () => {
    it('смена периода: статистика и сведения о расчёте очищены сразу, до ответа', async () => {
        const store = await loadInitial();
        expect(store.getState().callingStatistics.items).toHaveLength(1);
        getStatistics.mockReturnValueOnce(pending());
        setMonth(store);
        store.dispatch(getCallingStatistics());

        const calling = store.getState().callingStatistics;
        expect(calling.items).toBeNull();
        expect(calling.calculation).toBeNull();
        expect(calling.isLoading).toBe(true);
        expect(calling.isFetched).toBe(true);
    });

    it('«Пересчитать» тот же ключ: статистика и расчёт остаются', async () => {
        const store = await loadInitial();
        getReport.mockReturnValueOnce(pending());
        getStatistics.mockReturnValueOnce(pending());
        store.dispatch(recalculateReportData());

        const calling = store.getState().callingStatistics;
        expect(calling.isLoading).toBe(true);
        expect(calling.items).toHaveLength(1);
        expect(calling.calculation).toEqual(CALCULATION);
    });

    it('повторное «Применить» с тем же ключом статистику не очищает', async () => {
        const store = await loadInitial();
        getStatistics.mockReturnValueOnce(pending());
        store.dispatch(getCallingStatistics());

        expect(getStatistics).toHaveBeenCalledTimes(2);
        expect(store.getState().callingStatistics.items).toHaveLength(1);
    });

    it('возврат на ранее загруженный ключ до ответа по новому — запрашивается заново', async () => {
        const store = await loadInitial();
        markSavedFilterApplied();
        getReport.mockReturnValueOnce(pending());
        getStatistics.mockReturnValueOnce(pending());
        setMonth(store);
        store.dispatch(ensureReportData());
        expect(isLoadedKey('calling', DEFAULT_KEY)).toBe(false);

        getReport.mockResolvedValueOnce(REPORT_READY);
        getStatistics.mockResolvedValueOnce(CALLINGS_READY);
        setInitialPeriod(store);
        store.dispatch(ensureReportData());
        expect(getStatistics).toHaveBeenCalledTimes(3);
        expect(store.getState().callingStatistics.items).toBeNull();

        await flush();
        expect(store.getState().callingStatistics.items).toHaveLength(1);
        expect(isLoadedKey('calling', DEFAULT_KEY)).toBe(true);
    });
});
