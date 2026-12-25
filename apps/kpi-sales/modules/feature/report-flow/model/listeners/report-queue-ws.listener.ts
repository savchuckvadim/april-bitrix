import { isAnyOf, ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { WSClient } from '@workspace/ws';
import { FIRST_LOAD_DELIVERY } from '@workspace/app-metrics';
import { noteDelivery } from '@/modules/app/lib/metrics/delivery-note';
import { appActions } from '@/modules/app/model/AppSlice';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import { getWSClient } from '@/modules/app/model/ws-client';
import {
    pickCalculationInfo,
    type CalculationInfo,
} from '@/modules/shared/lib/calculation-info/calculation-info';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics';
import type { ReportCallingData } from '@/modules/entities/calling-statistics';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import { applyReportData, getReportData } from '../report-flow-thunks';
// Прямой путь, не барель фичи: нужен один thunk (без UI и хуков планов).
import { receiveReportPlans } from '@/modules/feature/plans/model/ready-plans.thunks';
import {
    clearPoll,
    isCurrentKey,
    isLoadedKey,
    markLoadedKey,
    schedulePoll,
} from '../report-queue.util';
import { calculationFailure } from '../report-flow-fetch-options';
import { receiveReportPartial } from '../receive-report-partial.thunk';
import type { ReportPartialPayload } from '../report-partial.types';

/** WS-события queue-флоу отчёта (зеркало KPI_REPORT_WS_EVENTS бэка). */
export const REPORT_QUEUE_WS_EVENTS = {
    REPORT_DONE: 'kpi-report:done',
    /** Промежуточный ответ отчёта (запросам с progressive): итогом не бывает. */
    REPORT_PARTIAL: 'kpi-report:partial',
    REPORT_ERROR: 'kpi-report:error',
    CALLING_DONE: 'kpi-report:calling-statistic:done',
    CALLING_ERROR: 'kpi-report:calling-statistic:error',
} as const;

/** Готовность расчёта: данные и сведения о расчёте (старый сервер их не шлёт). */
interface DonePayload<T> extends CalculationInfo {
    requestKey: string;
    data: T;
}

interface ErrorPayload {
    requestKey: string;
    message?: string;
}

const waitForConnection = async (wsClient: WSClient) =>
    new Promise<void>(resolve => {
        if (wsClient.socket.connected) resolve();
        else wsClient.socket.once('connect', () => resolve());
    });

/** Повторный setAppData (реинициализация домена) не должен плодить хендлеры. */
let handlersWired = false;

/**
 * Готовые результаты queue-расчётов отчёта/звонков: done-событие несёт
 * данные — применяем сразу, без дополнительного POST. Матчинг по
 * requestKey отбрасывает события устаревших фильтров; поллинг остаётся
 * самодостаточным фолбэком (WS может не подняться).
 *
 * kpi-report:partial — предварительные цифры отчёта: показать и ждать итог
 * дальше. Опрос гасит только итог (done) или ошибка, partial его не гасит,
 * а ставит заново, если он погас (П19 ревью): иначе вкладка, пришедшая в
 * предварительные цифры после сбоя опроса, ждала бы только WS.
 */
export const startReportQueueWsListener = (
    listener: ListenerMiddlewareInstance<
        RootState,
        AppDispatch,
        ThunkExtraArgument
    >,
) => {
    listener.startListening({
        matcher: isAnyOf(appActions.setAppData),
        effect: async (_action, { dispatch }) => {
            if (handlersWired) return;
            const wsClient = getWSClient();
            await waitForConnection(wsClient);
            handlersWired = true;

            wsClient.on(
                REPORT_QUEUE_WS_EVENTS.REPORT_DONE,
                (payload: DonePayload<ReportData[]>) => {
                    if (!payload?.requestKey) return;
                    if (!isCurrentKey('report', payload.requestKey)) return;
                    clearPoll('report');
                    noteDelivery(FIRST_LOAD_DELIVERY.ws);
                    dispatch(
                        applyReportData(
                            payload.data ?? [],
                            pickCalculationInfo(payload),
                        ),
                    );
                    // Планы по дням: готовые планы периода в том же событии
                    dispatch(receiveReportPlans(payload));
                    markLoadedKey('report', payload.requestKey);
                },
            );
            wsClient.on(
                REPORT_QUEUE_WS_EVENTS.REPORT_PARTIAL,
                (payload: ReportPartialPayload) => {
                    if (!payload?.requestKey) return;
                    const { requestKey } = payload;
                    // На экране предварительные цифры ключа — итог ещё
                    // впереди: опрос идёт дальше (и ставится, если погас).
                    noteDelivery(FIRST_LOAD_DELIVERY.ws);
                    if (dispatch(receiveReportPartial(payload))) {
                        schedulePoll('report', requestKey, () =>
                            void dispatch(
                                getReportData({
                                    poll: true,
                                    expectedKey: requestKey,
                                }),
                            ),
                        );
                    }
                },
            );
            wsClient.on(
                REPORT_QUEUE_WS_EVENTS.REPORT_ERROR,
                (payload: ErrorPayload) => {
                    if (!payload?.requestKey) return;
                    if (!isCurrentKey('report', payload.requestKey)) return;
                    clearPoll('report');
                    // Ключ помечен упавшим: сам он больше не запросится.
                    dispatch(
                        reportActions.setReportFailed(
                            calculationFailure({
                                keepsData: isLoadedKey(
                                    'report',
                                    payload.requestKey,
                                ),
                                // Ошибка расчёта и так повторяется с флагом.
                                forceRefresh: false,
                            }),
                        ),
                    );
                    console.error(
                        'kpi-report error:',
                        payload.message ?? 'расчёт упал',
                    );
                },
            );
            wsClient.on(
                REPORT_QUEUE_WS_EVENTS.CALLING_DONE,
                (payload: DonePayload<ReportCallingData[]>) => {
                    if (!payload?.requestKey) return;
                    if (!isCurrentKey('calling', payload.requestKey)) return;
                    clearPoll('calling');
                    noteDelivery(FIRST_LOAD_DELIVERY.ws);
                    dispatch(
                        callingStatisticsActions.setFetched(
                            payload.data ?? [],
                            pickCalculationInfo(payload),
                        ),
                    );
                    markLoadedKey('calling', payload.requestKey);
                },
            );
            wsClient.on(
                REPORT_QUEUE_WS_EVENTS.CALLING_ERROR,
                (payload: ErrorPayload) => {
                    if (!payload?.requestKey) return;
                    if (!isCurrentKey('calling', payload.requestKey)) return;
                    clearPoll('calling');
                    // Ошибка расчёта: явный повтор — с forceRefresh.
                    dispatch(
                        callingStatisticsActions.setFailed(
                            calculationFailure({
                                keepsData: isLoadedKey(
                                    'calling',
                                    payload.requestKey,
                                ),
                                // Ошибка расчёта и так повторяется с флагом.
                                forceRefresh: false,
                            }),
                        ),
                    );
                    console.error(
                        'calling-statistic error:',
                        payload.message ?? 'расчёт упал',
                    );
                },
            );
        },
    });
};
