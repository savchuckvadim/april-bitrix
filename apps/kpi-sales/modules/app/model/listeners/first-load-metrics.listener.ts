import {
    isAnyOf,
    type ListenerMiddlewareInstance,
    type UnknownAction,
} from '@reduxjs/toolkit';
import {
    FIRST_LOAD_DELIVERY,
    FIRST_LOAD_SOURCE,
    FIRST_LOAD_STAGE,
    type FirstLoadDelivery,
    type FirstLoadSource,
} from '@workspace/app-metrics';
// Прямые пути к слайсам, не барели: модуль подключает стор.
import { aiAnalyticsActions } from '@/modules/entities/ai-analytics/model/ai-analytics-slice';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { departmentActions } from '@/modules/entities/department/model/department-slice';
import { digestActions } from '@/modules/entities/digest/model/digest-slice';
import { financeActions } from '@/modules/entities/finance/model/finance-slice';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { wasSnapshotApplied } from '@/modules/feature/report-snapshot/model/snapshot-memory';
import { reportTypeActions } from '@/modules/feature/report-widget-type/model/ReportTypeSlice';
import { takeDelivery } from '../../lib/metrics/delivery-note';
import { firstLoad } from '../../lib/metrics/first-load';
import {
    FIRST_LOAD_DATA,
    isScreenShown,
    screenNeeds,
    type FirstLoadData,
} from '../../lib/metrics/screen-data.util';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState, ThunkExtraArgument } from '../store';

type MetricsListener = ListenerMiddlewareInstance<
    RootState,
    AppDispatch,
    ThunkExtraArgument
>;

interface Arrival {
    delivery: FirstLoadDelivery;
    source: FirstLoadSource;
}

/** Замер не важнее приложения: сбой эффекта не попадает в консоль. */
const safely = (run: () => void): void => {
    try {
        run();
    } catch {
        // молча
    }
};

/**
 * Стадии первой загрузки и момент «цифры на экране» — по действиям стора.
 * Цифры — данные источника текущей вкладки, в том числе предварительные и
 * снимок прошлого раза; заставка и каркас с прочерками цифрами не являются.
 * Запросы о замере знают только одно: чем пришёл ответ (delivery-note).
 */
export const startFirstLoadMetricsListener = (listener: MetricsListener) => {
    const arrived = new Map<FirstLoadData, Arrival>();
    let last: Arrival | null = null;

    const on = (
        matches: (action: UnknownAction) => boolean,
        effect: (action: UnknownAction, state: RootState) => void,
    ) =>
        listener.startListening({
            predicate: action => matches(action),
            effect: (action, { getState }) =>
                safely(() => effect(action, getState())),
        });

    /** Показаны ли цифры открытой вкладки — тогда замер закончен. */
    const evaluate = (state: RootState): void => {
        const page = state.reportType.current;
        firstLoad.setPage(page);
        if (last && isScreenShown(page, arrived, state.report.isAnswered)) {
            firstLoad.shown(last);
        }
    };

    const receive = (
        data: FirstLoadData,
        state: RootState,
        isSnapshot = false,
    ): void => {
        const delivery = takeDelivery();
        last = isSnapshot
            ? {
                  delivery: FIRST_LOAD_DELIVERY.none,
                  source: FIRST_LOAD_SOURCE.snapshot,
              }
            : { delivery, source: FIRST_LOAD_SOURCE.server };
        arrived.set(data, last);
        evaluate(state);
    };

    /** Источник открытой вкладки упал до цифр. */
    const fail = (data: FirstLoadData, state: RootState): void => {
        const page = state.reportType.current;
        if (!screenNeeds(page, data)) return;
        firstLoad.setPage(page);
        firstLoad.failed();
    };

    const stages = [
        [appActions.setAppData.match, FIRST_LOAD_STAGE.appData],
        [departmentActions.setStructure.match, FIRST_LOAD_STAGE.departments],
        [reportActions.setSavedFilter.match, FIRST_LOAD_STAGE.filter],
        [
            isAnyOf(
                reportActions.setLoadingReportStatus,
                callingStatisticsActions.setLoading,
                digestActions.pending,
            ),
            FIRST_LOAD_STAGE.firstRequest,
        ],
    ] as const;
    stages.forEach(([matches, stage]) =>
        on(matches, action => {
            // «Загрузка закончена» (false) первым запросом не является.
            if ('payload' in action && action.payload === false) return;
            firstLoad.mark(stage);
        }),
    );

    on(reportActions.setFetchedReport.match, (action, state) => {
        if (!reportActions.setFetchedReport.match(action)) return;
        const { report, provisional } = action.payload;
        // Пустой промежуточный ответ — ещё не цифры.
        if (provisional && !report.length) return;
        firstLoad.mark(FIRST_LOAD_STAGE.eventsShown);
        receive(FIRST_LOAD_DATA.report, state, wasSnapshotApplied(report));
    });
    on(callingStatisticsActions.setFetched.match, (action, state) => {
        if (!callingStatisticsActions.setFetched.match(action)) return;
        firstLoad.mark(FIRST_LOAD_STAGE.callsShown);
        receive(
            FIRST_LOAD_DATA.calling,
            state,
            wasSnapshotApplied(action.payload.items),
        );
    });
    on(
        isAnyOf(
            digestActions.arrived,
            digestActions.partialArrived,
            digestActions.showSnapshot,
        ),
        (action, state) => {
            // Ответ устаревшего дня редьюсер отбросил.
            if (!state.digest.data) return;
            firstLoad.mark(FIRST_LOAD_STAGE.digestShown);
            receive(
                FIRST_LOAD_DATA.digest,
                state,
                digestActions.showSnapshot.match(action),
            );
        },
    );
    on(financeActions.closedReady.match, (_action, state) =>
        receive(FIRST_LOAD_DATA.finance, state),
    );
    on(aiAnalyticsActions.sectionReady.match, (_action, state) =>
        receive(FIRST_LOAD_DATA.ai, state),
    );
    // Вкладку сменили или сервер ответил по событиям «в очереди» (заставка
    // снята) — цифры могли уже прийти.
    on(
        isAnyOf(
            reportTypeActions.setCurrentReportType,
            reportActions.setReportAnswered,
        ),
        (_action, state) => evaluate(state),
    );

    on(reportActions.setReportFailed.match, (_action, state) =>
        fail(FIRST_LOAD_DATA.report, state),
    );
    on(callingStatisticsActions.setFailed.match, (_action, state) =>
        fail(FIRST_LOAD_DATA.calling, state),
    );
    on(digestActions.failed.match, (_action, state) => {
        if (state.digest.status === 'error') {
            fail(FIRST_LOAD_DATA.digest, state);
        }
    });
    on(financeActions.closedFailed.match, (_action, state) =>
        fail(FIRST_LOAD_DATA.finance, state),
    );
    on(
        isAnyOf(appActions.setInitializedError, departmentActions.setError),
        () => firstLoad.failed(),
    );
};
