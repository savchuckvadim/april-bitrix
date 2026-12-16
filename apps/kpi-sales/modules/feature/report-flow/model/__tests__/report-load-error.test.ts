import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { departmentActions } from '@/modules/entities/department/model/department-slice';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { ensureReportData } from '../ensure-report-data.thunk';
import { recalculateReportData } from '../recalculate-report-data.thunk';
import { requestActiveReportData } from '../request-active-report-data.thunk';
import { retryFailedReportData } from '../retry-failed-report-data.thunk';
import { selectEventsSourceStatus } from '../report-source-status.selectors';
import {
    markSavedFilterApplied,
    resetReportFlowMemory,
} from '../report-queue.util';
import {
    FAILED,
    flush,
    makeReportFlowStore,
    READY,
    USERS,
    type TestStore,
} from './report-flow-fixtures';

/*
 * Ошибка расчёта не повторяется по кругу. Страховка загрузки
 * (ensureReportData) срабатывает при каждом маунте шапки, а шапка
 * размонтируется на каждой полноэкранной заставке: раньше после ошибки
 * запрос уходил снова и снова. Теперь упавший ключ запоминается, повтор —
 * только явным действием, и уходит с forceRefresh (бэк держит конверт
 * ошибки ~2 мин). Подменены только сетевые клиенты.
 */

interface RequestDto {
    forceRefresh?: boolean;
    filters: { userIds?: string[] };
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

/** Thunk флоу отчёта (запросы уходят асинхронно — run ждёт их). */
type FlowThunk = (dispatch: AppDispatch, getState: () => RootState) => void;

const run = async (store: TestStore, thunk: FlowThunk) => {
    store.dispatch(thunk);
    await flush();
};

/** Маунт шапки отчёта (useReportFlow) — страховка загрузки. */
const mountHeader = (store: TestStore) => run(store, ensureReportData());

const requestOf = (
    mock: typeof getReport,
    call: number,
): RequestDto | undefined => mock.mock.calls[call]?.[0] as RequestDto | undefined;

beforeEach(() => {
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
    vi.restoreAllMocks();
});

describe('ошибка расчёта событий — без повтора по кругу', () => {
    it('ошибка → ровно один запрос, сколько бы раз ни монтировалась шапка', async () => {
        getReport.mockResolvedValue(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);
        await mountHeader(store);
        await mountHeader(store);
        await mountHeader(store);

        expect(getReport).toHaveBeenCalledTimes(1);
        expect(store.getState().report.failure?.kind).toBe('calculation');
        expect(store.getState().report.isLoading).toBe(false);
    });

    it('«Повторить» — второй запрос, с forceRefresh; потом снова только по кнопке', async () => {
        getReport.mockResolvedValue(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);

        await run(store, retryFailedReportData());
        expect(getReport).toHaveBeenCalledTimes(2);
        expect(requestOf(getReport, 1)?.forceRefresh).toBe(true);

        await mountHeader(store);
        await mountHeader(store);
        expect(getReport).toHaveBeenCalledTimes(2);
    });

    it('«Повторить» удался — данные загружены, отметка ошибки снята', async () => {
        getReport.mockResolvedValueOnce(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);
        await run(store, retryFailedReportData());

        expect(store.getState().report.failure).toBeNull();
        expect(store.getState().report.isFetched).toBe(true);
        await mountHeader(store);
        expect(getReport).toHaveBeenCalledTimes(2);
    });

    it('«Повторить» запрашивает только упавший источник', async () => {
        getReport.mockResolvedValueOnce(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);
        await run(store, retryFailedReportData());

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(getStatistics).toHaveBeenCalledTimes(1);
    });

    it('«Применить» с тем же фильтром — явный повтор, тоже с forceRefresh', async () => {
        getReport.mockResolvedValueOnce(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);
        await run(store, requestActiveReportData());

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(requestOf(getReport, 1)?.forceRefresh).toBe(true);
    });

    it('«Пересчитать» после ошибки — запрос уходит', async () => {
        getReport.mockResolvedValueOnce(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);
        await run(store, recalculateReportData());

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(requestOf(getReport, 1)?.forceRefresh).toBe(true);
    });

    it('смена фильтра после ошибки — новый ключ запрашивается обычным запросом', async () => {
        getReport.mockResolvedValueOnce(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);
        store.dispatch(departmentActions.setDepartmentCurrent([USERS[2]!]));
        await mountHeader(store);

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(requestOf(getReport, 1)?.forceRefresh).toBeFalsy();
        expect(requestOf(getReport, 1)?.filters.userIds).toEqual(['3']);
        expect(store.getState().report.failure).toBeNull();
    });

    it('упал пересчёт загруженного ключа — прежние строки остаются, источник готов (ошибка только плашкой), повтора нет', async () => {
        getReport.mockResolvedValueOnce({
            status: 'ready',
            data: [{ user: { ID: '1' }, kpi: [] }],
        });
        const store = makeReportFlowStore();
        await mountHeader(store);
        getReport.mockResolvedValueOnce(FAILED);
        await run(store, recalculateReportData());
        await mountHeader(store);

        expect(getReport).toHaveBeenCalledTimes(2);
        expect(store.getState().report.failure).toEqual({
            kind: 'calculation',
            keepsData: true,
            forceRefresh: true,
        });
        expect(store.getState().report.report).toHaveLength(1);
        // Планы, конверсии и Excel видят данные того же периода.
        expect(selectEventsSourceStatus(store.getState())).toBe('ready');
    });
});

describe('ошибка расчёта звонков — без повтора по кругу', () => {
    it('ошибка → один запрос; «Повторить» — звонки с forceRefresh, события не трогаются', async () => {
        getStatistics.mockResolvedValueOnce(FAILED);
        const store = makeReportFlowStore({ tab: EReportType.CALLINGS });
        await mountHeader(store);
        await mountHeader(store);

        expect(getStatistics).toHaveBeenCalledTimes(1);
        expect(store.getState().callingStatistics.failure?.kind).toBe(
            'calculation',
        );

        await run(store, retryFailedReportData());
        expect(getStatistics).toHaveBeenCalledTimes(2);
        expect(requestOf(getStatistics, 1)?.forceRefresh).toBe(true);
        expect(getReport).toHaveBeenCalledTimes(1);
        expect(store.getState().callingStatistics.failure).toBeNull();
    });
});

describe('«Повторить» в окне ~400 мс после стрелок', () => {
    it('запрос нового периода запланирован — повтор не уходит (ошибка от прежнего периода)', async () => {
        getStatistics.mockResolvedValueOnce(FAILED);
        const store = makeReportFlowStore();
        await mountHeader(store);
        store.dispatch(reportActions.setPeriodRequestScheduled(true));

        await run(store, retryFailedReportData());

        expect(getStatistics).toHaveBeenCalledTimes(1);
    });
});

describe('«Повторить» без ошибок', () => {
    it('ничего не упало — запросов нет', async () => {
        const store = makeReportFlowStore();
        await mountHeader(store);
        await run(store, retryFailedReportData());

        expect(getReport).toHaveBeenCalledTimes(1);
        expect(getStatistics).toHaveBeenCalledTimes(1);
    });
});
