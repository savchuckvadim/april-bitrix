import {
    CallingStatisticResponseDto,
    GetCallingStatisticDto,
} from '@workspace/nest-kpi-report-sales-api';
import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { noteResponseDelivery } from '@/modules/app/lib/metrics/delivery-note';
import {
    pickCalculationInfo,
    type WithCalculationInfo,
} from '@/modules/shared/lib/calculation-info/calculation-info';
import {
    modifyDateToReportRequest,
    ReportDateType,
} from '@/modules/entities/report';
import { ReportCallingData } from '@/modules/entities/calling-statistics';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics';
import { CallingStatisticsHelper } from '@/modules/entities/calling-statistics';
import { safeSocketId } from '@/modules/entities/airtime';
import {
    buildReportFlowRequestKey,
    forgetLoadedKey,
    isCurrentKey,
    isLoadedKey,
    markLoadedKey,
    abandonCurrentKey,
    REPORT_FLOW_POLL_INTERVAL_MS,
    restartPollPace,
    schedulePoll,
    setCurrentKey,
} from './report-queue.util';
import {
    calculationFailure,
    isRepeatRequest,
    isStaleRepeat,
    resolveForceRefresh,
    shouldDeferStaleRepeat,
    transportFailure,
    transportFailureStep,
    type FailedRequest,
    type ReportFlowFetchOptions,
} from './report-flow-fetch-options';
import { QUICK_PERIOD_REQUEST_DELAY_MS } from '../lib/quick-period.consts';

const callingStatisticsHelper = new CallingStatisticsHelper();

/**
 * Статистика звонков по текущему выбору сотрудников и датам отчёта.
 *
 * Режим очереди (mode=queue): мгновенный конверт; queued → поллинг (первые
 * опросы раз в 2 с, дальше раз в 7 с) + WS kpi-report:calling-statistic:done;
 * ответ «в очереди» снимает стартовую заставку вкладки «Звонки» (дальше блок
 * сам пишет «загружаем…»). Прежний guard по isLoading УДАЛЁН —
 * он был причиной бага «смена периода не перезапрашивает»: пока первый
 * запрос висел под задушенным лимитером, isLoading залипал и все
 * последующие вызовы молча выходили, а доехавший старый ответ записывал
 * числа чужого периода. Теперь смена фильтра устаревает предыдущий ключ,
 * его ответы отбрасываются.
 *
 * Ошибка расчёта (конверт error) помечает ключ упавшим: сам он больше не
 * запрашивается (ensureReportData), явный повтор уходит с forceRefresh.
 * Сбой транспорта (5xx, таймаут, сеть — и на POST поллинга) — не ошибка
 * расчёта: один автоматический повтор без флага, и только его сбой
 * помечает ключ (повтор тоже без флага) — см. report-flow-fetch-options.
 * Статистика при сбое не подменяется пустой: награды по ней не считаются.
 */
export const getCallingStatistics =
    (options: ReportFlowFetchOptions = {}) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const { app, department, report, callingStatistics } = state;

        if (!app.bitrix.user || department.status !== 'ready') {
            return;
        }

        const users = department.current.length
            ? department.current
            : department.items;
        const from = report.date[ReportDateType.FROM];
        const to = report.date[ReportDateType.TO];
        if (!from || !to || !users.length) return;

        // Ключ — ISO из стейта (совпадает с нормализованным эхом бэка).
        const requestKey = buildReportFlowRequestKey(from, to, users);
        // Повтор по таймеру по устаревшему ключу (фильтр сменился без
        // запроса или ждёт стрелок) не уходит — и его forceRefresh тоже;
        // пересчёт того же ключа в окне стрелок откладывается до его конца.
        if (
            isStaleRepeat(options, requestKey, report.isPeriodRequestScheduled)
        ) {
            if (shouldDeferStaleRepeat(options, requestKey)) {
                // Пересчёт того же периода — после окна стрелок; ключ не
                // бросается, и запрос стрелок по нему гасится как дубль.
                schedulePoll(
                    'calling',
                    requestKey,
                    () => void dispatch(getCallingStatistics(options)),
                    QUICK_PERIOD_REQUEST_DELAY_MS,
                );
                return;
            }
            if (options.expectedKey) {
                abandonCurrentKey('calling', options.expectedKey);
            }
            return;
        }
        const forceRefresh = resolveForceRefresh(
            options,
            isCurrentKey('calling', requestKey)
                ? callingStatistics.failure
                : null,
        );
        /** Обстоятельства запроса для отметки ошибки (данные — на момент ошибки). */
        const failedRequest = (): FailedRequest => ({
            keepsData: isLoadedKey('calling', requestKey),
            forceRefresh: forceRefresh === true,
        });
        // Тот же ключ уже в работе — не дублируем (poll и forceRefresh
        // проходят всегда). Его данные очищены, когда он ушёл.
        if (
            !isRepeatRequest(options) &&
            !options.forceRefresh &&
            isCurrentKey('calling', requestKey) &&
            callingStatistics.isLoading
        ) {
            return;
        }
        setCurrentKey('calling', requestKey);
        // Загрузка — раньше очистки: кто читает стор по действию очистки
        // (награды), видит «грузится», а не «готово, но пусто».
        if (!isRepeatRequest(options)) {
            // Новый запрос — его опросы снова начинаются с частых.
            restartPollPace('calling');
            dispatch(callingStatisticsActions.setLoading(true));
        }
        // Новый ключ: статистика прежнего периода/состава под новым фильтром
        // не показывается — очищаем до ответа. Тот же, уже загруженный ключ
        // («Пересчитать», повторное «Применить») данные сохраняет.
        if (!isLoadedKey('calling', requestKey)) {
            forgetLoadedKey('calling');
            dispatch(callingStatisticsActions.clearData());
        }

        // В Битрикс — исторический dd.MM.yyyy с +1 днём (инцидент
        // 2026-07-30: ISO ломал списковые фильтры дат).
        const bitrixDates = modifyDateToReportRequest(from, to);

        const request = {
            domain: app.domain,
            filters: {
                dateFrom: bitrixDates.from,
                dateTo: bitrixDates.to,
                departament: users,
            },
            mode: 'queue',
            socketId: safeSocketId(),
            forceRefresh,
        } as unknown as GetCallingStatisticDto;

        try {
            // Сгенерированный клиент о сведениях расчёта ещё не знает.
            const envelope: WithCalculationInfo<CallingStatisticResponseDto> =
                await callingStatisticsHelper.getStatistics(request);

            // Фильтр сменился, пока летел ответ — он устарел.
            if (!isCurrentKey('calling', requestKey)) return;

            if (envelope.status === 'queued') {
                // Сервер ответил: стартовая заставка «Звонков» больше не нужна.
                if (!getState().callingStatistics.isAnswered) {
                    dispatch(callingStatisticsActions.setAnswered());
                }
                schedulePoll('calling', requestKey, () =>
                    void dispatch(
                        getCallingStatistics({ poll: true, expectedKey: requestKey }),
                    ),
                );
                return;
            }
            if (envelope.status === 'error') {
                console.error(
                    'calling statistics error:',
                    envelope.message ?? 'расчёт упал',
                );
                // Ключ помечен упавшим: сам он больше не запросится.
                dispatch(
                    callingStatisticsActions.setFailed(
                        calculationFailure(failedRequest()),
                    ),
                );
                return;
            }

            noteResponseDelivery(options.poll);
            dispatch(
                callingStatisticsActions.setFetched(
                    (envelope.data ?? []) as unknown as ReportCallingData[],
                    pickCalculationInfo(envelope),
                ),
            );
            // Статистика получена — загружена для этого ключа (ошибка
            // расчёта и сбой запроса сюда не доходят и отметку не ставят).
            markLoadedKey('calling', requestKey);
        } catch (error) {
            if (!isCurrentKey('calling', requestKey)) return;
            console.error('calling statistics error:', error);
            if (transportFailureStep(options) === 'retry') {
                // Тот же запрос ещё раз (с тем же forceRefresh), загрузка
                // продолжается: бэк мог перезапускаться — ему дают прежний
                // интервал, а не частый опрос.
                schedulePoll(
                    'calling',
                    requestKey,
                    () =>
                        void dispatch(
                            getCallingStatistics({
                                ...options,
                                forceRefresh,
                                transportRetry: true,
                                expectedKey: requestKey,
                            }),
                        ),
                    REPORT_FLOW_POLL_INTERVAL_MS,
                );
                return;
            }
            dispatch(
                callingStatisticsActions.setFailed(
                    transportFailure(failedRequest()),
                ),
            );
        }
    };
