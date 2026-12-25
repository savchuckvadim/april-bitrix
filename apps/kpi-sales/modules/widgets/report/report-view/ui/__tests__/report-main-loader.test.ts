import { createElement, type ComponentType, type PropsWithChildren } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { Store } from '@reduxjs/toolkit';
import { PROCESSING_TEXTS } from '@workspace/april-ui/feedback';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { airtimeReducer } from '@/modules/entities/airtime/model/airtime-slice';
import { financeReducer } from '@/modules/entities/finance/model/finance-slice';
import { conversionsReducer } from '@/modules/feature/report-conversions/model/conversions-slice';
import { mergedReportReducer } from '@/modules/feature/merged-kpi-calling-report/model/MergedReportSlice';
import { plansReducer } from '@/modules/feature/plans/model/plans-slice';
import { portalViewReducer } from '@/modules/feature/portal-view/model/portal-view-slice';
import { reportSnapshotReducer } from '@/modules/feature/report-snapshot/model/report-snapshot-slice';
import { uiSettingsReducer } from '@/modules/feature/ui-settings/model/ui-settings-slice';
import { applyReportData } from '@/modules/feature/report-flow/model/apply-report-data.thunk';
import { reportTypeActions } from '@/modules/feature/report-widget-type/model/ReportTypeSlice';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { REPORT_LOAD_FAILURE_KIND } from '@/modules/shared/lib/report-load-failure/report-load-failure';
import {
    makeReportFlowStore,
    type TestStore,
} from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
import { ReportProvider } from '../../../report-provider/ui/ReportProvider';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';
import { resetReportWaitMemory } from '../../lib/report-wait.memory';
import { Report } from '../Report';

/*
 * Тело отчёта на настоящем сторе при долгом расчёте: каркас → главный лоадер
 * → цифры; шапка каркаса страницы остаётся.
 */

// Блоки с собственными запросами и ряд вкладок — метками: проверяется гейт.
vi.mock('@/modules/feature', () => ({ ReportType: () => 'РЯД_ВКЛАДОК' }));
vi.mock('../blocks/PlansBlock', () => ({ PlansBlock: () => null }));
vi.mock('../blocks/AirtimeBlock', () => ({ AirtimeBlock: () => 'ЭФИР' }));
vi.mock('../blocks/lazy', () => ({
    ConversionsBlock: () => null,
    AirtimeWidget: () => null,
    AiAnalyticsReport: () => null,
    DigestReport: () => 'ДАЙДЖЕСТ',
    FinanceReport: () => null,
}));
// Счётчик заставки рисуется только в браузере — меткой с его пропсами.
vi.mock('@workspace/april-ui/feedback', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/april-ui/feedback')>()),
    GradientCountdown: (props: { duration: number; finishedLabel: string }) =>
        `СЧЁТЧИК:${props.duration}:${props.finishedLabel}`,
}));
// Обвязка каркаса страницы: нужна только шапка на месте.
vi.mock('../../../report-provider/hooks/use-report-provider', () => ({
    useReportProvider: () => ({
        mounted: true,
        isDevProcessingPreview: false,
        view: 'content',
        isFilterOpen: false,
        setIsFilterOpen: () => undefined,
    }),
}));
vi.mock('../../../report-header', () => ({ ReportHeader: () => 'ШАПКА_ПЕРИОД' }));
vi.mock('../../../report-filter', () => ({
    ReportFilter: () => null,
    ReportFilterBackdrop: () => null,
}));
vi.mock('../../../report-provider/ui/ReportLoadErrorNotice', () => ({
    ReportLoadErrorNotice: () => null,
}));
vi.mock('@/modules/feature/view-as', () => ({ ViewAsBanner: () => null }));
vi.mock('@/modules/feature/report-widget-type/ui/ReportTypeUrlSync', () => ({
    ReportTypeUrlSync: () => null,
}));

const StoreProvider = Provider as unknown as ComponentType<
    PropsWithChildren<{ store: Store }>
>;

const makeStore = (): TestStore =>
    makeReportFlowStore({
        tab: EReportType.EVENTS,
        reducers: {
            airtime: airtimeReducer,
            finance: financeReducer,
            conversions: conversionsReducer,
            mergedReport: mergedReportReducer,
            plans: plansReducer,
            portalView: portalViewReducer,
            reportSnapshot: reportSnapshotReducer,
            uiSettings: uiSettingsReducer,
        },
    });

const render = (store: TestStore): string =>
    renderToStaticMarkup(
        createElement(
            StoreProvider,
            { store: store as unknown as Store },
            createElement(ReportProvider, null, createElement(Report)),
        ),
    );

const ROW = {
    id: 1,
    user: { ID: '1' },
    userName: 'Имя1',
    kpi: [{ id: 1, action: { innerCode: 'call_done', name: 'Звонок' }, count: 5 }],
} as unknown as ReportData;

const START = new Date('2026-12-25T09:00:00Z').getTime();
const after = (ms: number) => vi.setSystemTime(START + ms);
const isLoader = (markup: string) => markup.includes(PROCESSING_TEXTS.title);

beforeEach(() => {
    vi.useFakeTimers();
    after(0);
    resetReportWaitMemory();
});
afterEach(() => {
    vi.useRealTimers();
});

describe('тело отчёта при долгом расчёте', () => {
    it('каркас → лоадер → цифры, шапка и вкладки на месте', () => {
        const store = makeStore();
        store.dispatch(reportActions.setLoadingReportStatus(true));

        const skeleton = render(store);
        expect(skeleton).toContain(REPORT_BLOCKS_TEXT.eventsPending);
        expect(isLoader(skeleton)).toBe(false);

        after(3_000);
        const loader = render(store);
        expect(isLoader(loader)).toBe(true);
        expect(loader).not.toContain(REPORT_BLOCKS_TEXT.eventsPending);
        expect(loader).not.toContain('ЭФИР');
        expect(loader).toContain('ШАПКА_ПЕРИОД');
        expect(loader).toContain('РЯД_ВКЛАДОК');
        expect(loader).not.toContain(REPORT_BLOCKS_TEXT.longWait[0]);
        // Конец счётчика — «ещё считаем», а не «почти готово».
        const label = REPORT_BLOCKS_TEXT.mainLoaderStillCounting;
        expect(loader).toContain(`СЧЁТЧИК:60:${label}`);

        after(63_000);
        const late = render(store);
        expect(late).toContain(REPORT_BLOCKS_TEXT.longWait[1]);
        expect(late).toContain(`СЧЁТЧИК:0:${label}`);

        store.dispatch(applyReportData([ROW]));
        const data = render(store);
        expect(isLoader(data)).toBe(false);
        expect(data).toContain('Имя1');
    });

    it('«Дайджест» лоадер не закрывает, возврат на вкладку — сразу лоадер', () => {
        const store = makeStore();
        store.dispatch(reportActions.setLoadingReportStatus(true));
        render(store);

        after(10_000);
        store.dispatch(reportTypeActions.setCurrentReportType(EReportType.DIGEST));
        const digest = render(store);
        expect(digest).toContain('ДАЙДЖЕСТ');
        expect(isLoader(digest)).toBe(false);

        store.dispatch(reportTypeActions.setCurrentReportType(EReportType.EVENTS));
        expect(isLoader(render(store))).toBe(true);
    });

    it('новый период — снова каркас', () => {
        const store = makeStore();
        store.dispatch(reportActions.setLoadingReportStatus(true));
        render(store);
        after(10_000);
        expect(isLoader(render(store))).toBe(true);

        store.dispatch(
            reportActions.setShownPeriod({
                ...store.getState().report.date,
                from: '2026-11-10',
            }),
        );
        expect(isLoader(render(store))).toBe(false);
    });

    it('запрос упал — «не загрузилось» вместо лоадера', () => {
        const store = makeStore();
        store.dispatch(reportActions.setLoadingReportStatus(true));
        render(store);
        after(10_000);

        store.dispatch(
            reportActions.setReportFailed({
                kind: REPORT_LOAD_FAILURE_KIND.calculation,
                keepsData: false,
                forceRefresh: false,
            }),
        );
        const failed = render(store);
        expect(isLoader(failed)).toBe(false);
        expect(failed).toContain(REPORT_BLOCKS_TEXT.eventsFailed);
    });

    it('«Звонки» ждут звонки: события пришли — лоадер всё равно есть', () => {
        const store = makeStore();
        store.dispatch(applyReportData([ROW]));
        store.dispatch(reportTypeActions.setCurrentReportType(EReportType.CALLINGS));
        store.dispatch(callingStatisticsActions.setLoading(true));
        render(store);

        after(3_000);
        expect(isLoader(render(store))).toBe(true);

        store.dispatch(callingStatisticsActions.setFetched([]));
        expect(isLoader(render(store))).toBe(false);
    });
});
