import {
    configureStore,
    createListenerMiddleware,
} from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Стадии и «цифры на экране» ставятся по действиям стора. */

const tracker = vi.hoisted(() => ({
    mark: vi.fn(),
    setPage: vi.fn(),
    shown: vi.fn(),
    failed: vi.fn(),
}));

vi.mock('../../../lib/metrics/first-load', () => ({ firstLoad: tracker }));

import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { departmentActions } from '@/modules/entities/department/model/department-slice';
import { digestActions } from '@/modules/entities/digest/model/digest-slice';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { markSnapshotApplied } from '@/modules/feature/report-snapshot/model/snapshot-memory';
import { reportTypeActions } from '@/modules/feature/report-widget-type/model/ReportTypeSlice';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { noteDelivery } from '../../../lib/metrics/delivery-note';
import { appActions } from '../../AppSlice';
import { startFirstLoadMetricsListener } from '../first-load-metrics.listener';

/** Ровно те куски стора, что читает слушатель. */
const setup = (page: EReportType) => {
    const listener = createListenerMiddleware();
    const state = {
        reportType: { current: page },
        report: { isAnswered: false },
        digest: { data: {} as object | null, status: 'ready' },
    };
    const store = configureStore({
        reducer: (current = state, action) => {
            if (reportTypeActions.setCurrentReportType.match(action)) {
                return { ...current, reportType: { current: action.payload } };
            }
            if (
                reportActions.setFetchedReport.match(action) ||
                reportActions.setReportAnswered.match(action)
            ) {
                return { ...current, report: { isAnswered: true } };
            }
            return current;
        },
        middleware: getDefault =>
            getDefault({ serializableCheck: false }).prepend(
                listener.middleware,
            ),
    });
    startFirstLoadMetricsListener(
        listener as unknown as Parameters<
            typeof startFirstLoadMetricsListener
        >[0],
    );
    return store;
};

const fetched = (report: unknown[] = [], provisional: object | null = null) =>
    reportActions.setFetchedReport({
        report,
        provisional,
        dateFieldId: '',
        actionFieldId: '',
    } as never);

const marked = () => tracker.mark.mock.calls.map(([stage]) => stage);

describe('слушатель замера первой загрузки (kpi-sales)', () => {
    beforeEach(() => vi.clearAllMocks());

    it('стадии загрузки — по действиям цепочки', () => {
        const store = setup(EReportType.EVENTS);
        store.dispatch(appActions.setAppData({} as never));
        store.dispatch(departmentActions.setStructure({} as never));
        store.dispatch(reportActions.setSavedFilter(null));
        store.dispatch(reportActions.setLoadingReportStatus(false));
        store.dispatch(reportActions.setLoadingReportStatus(true));

        expect(marked()).toStrictEqual([
            'app-data',
            'departments',
            'filter',
            'first-request',
        ]);
        expect(tracker.shown).not.toHaveBeenCalled();
    });

    it('цифры событий по сокету — показаны', () => {
        const store = setup(EReportType.EVENTS);
        noteDelivery('ws');
        store.dispatch(fetched([{}]));

        expect(marked()).toContain('events-shown');
        expect(tracker.setPage).toHaveBeenLastCalledWith('events');
        expect(tracker.shown).toHaveBeenCalledWith({
            delivery: 'ws',
            source: 'server',
        });
    });

    it('снимок прошлого раза помечен своим source', () => {
        const store = setup(EReportType.EVENTS);
        const report = [{}];
        markSnapshotApplied(report);
        store.dispatch(fetched(report));

        expect(tracker.shown).toHaveBeenCalledWith({
            delivery: 'none',
            source: 'snapshot',
        });
    });

    it('пустой промежуточный ответ цифрами не считается', () => {
        const store = setup(EReportType.EVENTS);
        store.dispatch(fetched([], {}));
        expect(tracker.shown).not.toHaveBeenCalled();
    });

    it('«Все»: звонки до ответа по событиям скрыты заставкой', () => {
        const store = setup(EReportType.All);
        store.dispatch(callingStatisticsActions.setFetched([]));
        expect(tracker.shown).not.toHaveBeenCalled();

        store.dispatch(reportActions.setReportAnswered());
        expect(tracker.shown).toHaveBeenCalledTimes(1);
    });

    it('«Объединённый» ждёт оба источника', () => {
        const store = setup(EReportType.MERGED);
        store.dispatch(fetched([{}]));
        expect(tracker.shown).not.toHaveBeenCalled();

        store.dispatch(callingStatisticsActions.setFetched([]));
        expect(tracker.shown).toHaveBeenCalledTimes(1);
    });

    it('«Дайджест»: события не в счёт, показывают данные дня', () => {
        const store = setup(EReportType.DIGEST);
        store.dispatch(fetched([{}]));
        expect(tracker.shown).not.toHaveBeenCalled();

        store.dispatch(digestActions.arrived({ requestKey: 'k', data: {} as never }));
        expect(marked()).toContain('digest-shown');
        expect(tracker.shown).toHaveBeenCalledTimes(1);
    });

    it('смена вкладки на уже загруженную — показаны', () => {
        const store = setup(EReportType.DIGEST);
        store.dispatch(fetched([{}]));
        store.dispatch(
            reportTypeActions.setCurrentReportType(EReportType.EVENTS),
        );
        expect(tracker.shown).toHaveBeenCalledTimes(1);
    });

    it('упал источник открытой вкладки — ошибка, чужой — нет', () => {
        const store = setup(EReportType.CALLINGS);
        store.dispatch(reportActions.setReportFailed({} as never));
        expect(tracker.failed).not.toHaveBeenCalled();

        store.dispatch(callingStatisticsActions.setFailed({} as never));
        expect(tracker.failed).toHaveBeenCalledTimes(1);
    });

    it('ошибка инициализации — ошибка замера, сбой трекера не виден', () => {
        const error = vi.spyOn(console, 'error');
        tracker.mark.mockImplementationOnce(() => {
            throw new Error('замер');
        });
        const store = setup(EReportType.All);
        store.dispatch(appActions.setAppData({} as never));
        store.dispatch(appActions.setInitializedError({ errorMessage: 'x' }));

        expect(tracker.failed).toHaveBeenCalledTimes(1);
        expect(error).not.toHaveBeenCalled();
    });
});
