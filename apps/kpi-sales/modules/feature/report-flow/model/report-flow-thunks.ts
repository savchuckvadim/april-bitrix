import { ReportGetRequestDto } from '@workspace/nest-kpi-report-sales-api';
import { pickCalculationInfo } from '@/modules/shared/lib/calculation-info/calculation-info';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { logClient } from '@/modules/app/lib/helper/logClient';
import { noteResponseDelivery } from '@/modules/app/lib/metrics/delivery-note';
import {
    departmentActions,
    resolveSavedSelection,
} from '@/modules/entities/department';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report';
import { modifyDateToReportRequest } from '@/modules/entities/report';
import { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import { ReportHelper } from '@/modules/entities/report/lib/api/report-helper';
import { ReportFilterHelper } from '@/modules/entities/report/lib/api/filter-helper';
import { NO_SAVED_FILTER } from '@/modules/entities/report/lib/api/saved-filter.types';
import { safeSocketId } from '@/modules/entities/airtime';
// Прямой путь, не барель фичи: нужен один thunk (без UI и хуков планов).
import { receiveReportPlans } from '@/modules/feature/plans/model/ready-plans.thunks';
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
import { applyReportData } from './apply-report-data.thunk';
import { receiveReportPartial } from './receive-report-partial.thunk';
import {
    REPORT_PARTIAL_STATUS,
    type KpiReportEnvelope,
} from './report-partial.types';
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
import { takeSavedFilter } from './saved-filter-request';
import {
    isPortalColumnsSet,
    startActionsOf,
} from '../lib/portal-columns.util';
import { QUICK_PERIOD_REQUEST_DELAY_MS } from '../lib/quick-period.consts';
import {
    buildSaveFilterDto,
    selectFilterValuesToSave,
} from '../lib/save-filter.util';

const reportHelper = new ReportHelper();
const filterHelper = new ReportFilterHelper();

/** v2-режим дат ↔ фронтовый EReportDateMode (custom ↔ range). */
const toReportDateMode = (mode: string): EReportDateMode =>
    mode === 'custom' ? EReportDateMode.RANGE : (mode as EReportDateMode);

/**
 * Применение сохранённого фильтра (даты + выбор сотрудников).
 * Вызывается listener'ом после загрузки структуры отделов; сам запрос
 * фильтра к этому моменту обычно уже в пути — он уходит вместе с запросом
 * структуры (department-app.listener). Завершается action'ом setSavedFilter
 * — триггером загрузки отчёта и статистики.
 */
export const loadSavedFilter =
    () => async (dispatch: AppDispatch, getState: () => RootState) => {
        const state = getState();
        const { app, department } = state;
        // viewAs: читаем сохранённый фильтр просматриваемого пользователя
        // («как видит он»); запись фильтра в этом режиме заблокирована.
        const user = app.viewAs.user ?? app.bitrix.user;
        if (!user) return;

        let answer = NO_SAVED_FILTER;
        try {
            // Запрос обычно уже ушёл вместе со структурой (saved-filter-request).
            answer = await takeSavedFilter(app.domain, Number(user.ID), () =>
                filterHelper.getSaved(app.domain, Number(user.ID)),
            );
        } catch (error) {
            logClient(
                {
                    title: 'saved filter',
                    level: 'error',
                    context: 'loadSavedFilter',
                    message: 'Не удалось загрузить сохранённый фильтр',
                    domain: app.domain,
                    userId: user.ID,
                },
                { error: error instanceof Error ? error.message : error },
            );
        }

        const { filter: saved } = answer;
        if (saved) {
            // Период фильтра при входе: день / неделя / месяц — ТЕКУЩИЙ
            // период режима (пролистанное стрелками не сохраняется и не
            // восстанавливается), «Диапазон» — сохранённые даты; пустая
            // дата диапазона оставляет прежнюю. Листание сбрасывается.
            dispatch(
                reportActions.setPeriod({
                    mode: toReportDateMode(saved.dates.mode),
                    [ReportDateType.FROM]: saved.dates.from ?? '',
                    [ReportDateType.TO]: saved.dates.to ?? '',
                }),
            );

            const savedIds = new Set(
                resolveSavedSelection(department.departments, saved),
            );
            if (savedIds.size) {
                // Пересечение с видимым периметром: сохранённый выбор не
                // может расширить права (роль могла измениться).
                const users = department.items.filter(u =>
                    savedIds.has(Number(u.ID)),
                );
                if (users.length) {
                    dispatch(departmentActions.setDepartmentCurrent(users));
                }
            }
        }

        dispatch(reportActions.setDefaultActions(answer.defaultActions));
        dispatch(reportActions.setSavedFilter(startActionsOf(answer)));
    };

// Применение данных отчёта — свой модуль (его зовут и приём промежуточного
// ответа, и снимок браузера); прежний путь импорта сохраняется.
export { applyReportData } from './apply-report-data.thunk';

/**
 * Загрузка KPI-отчёта по текущему выбору сотрудников и датам.
 *
 * Режим очереди (mode=queue) с отчётом по частям (progressive): мгновенный
 * конверт {status,...}; queued → поллинг (первые опросы раз в 2 с, дальше
 * раз в 7 с) + WS kpi-report:done; partial — предварительные цифры:
 * показать и ждать итог дальше, опрос не гаснет (receiveReportPartial).
 * Ответ «в очереди» снимает стартовую заставку: дальше блоки сами пишут
 * «считаем…». Смена фильтра БОЛЬШЕ НЕ
 * блокируется активной загрузкой (раньше guard по isLoading молча
 * проглатывал перезапрос, пока висел долгий sync-запрос): новый ключ
 * просто устаревает предыдущий, его ответы отбрасываются.
 *
 * Ошибка расчёта (конверт error) помечает ключ упавшим: сам он больше не
 * запрашивается (ensureReportData), явный повтор уходит с forceRefresh.
 * Сбой транспорта (5xx, таймаут, сеть — и на POST поллинга) — не ошибка
 * расчёта: один автоматический повтор без флага, и только его сбой
 * помечает ключ (повтор тоже без флага) — см. report-flow-fetch-options.
 */
export const getReportData =
    (options: ReportFlowFetchOptions = {}) =>
    async (dispatch: AppDispatch, getState: () => RootState) => {
        const state = getState();
        const { app, department, report } = state;
        const user = app.bitrix.user;

        if (!user || department.status !== 'ready') {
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
                    'report',
                    requestKey,
                    () => void dispatch(getReportData(options)),
                    QUICK_PERIOD_REQUEST_DELAY_MS,
                );
                return;
            }
            if (options.expectedKey) {
                abandonCurrentKey('report', options.expectedKey);
            }
            return;
        }
        const forceRefresh = resolveForceRefresh(
            options,
            isCurrentKey('report', requestKey) ? report.failure : null,
        );
        /** Обстоятельства запроса для отметки ошибки (данные — на момент ошибки). */
        const failedRequest = (): FailedRequest => ({
            keepsData: isLoadedKey('report', requestKey),
            forceRefresh: forceRefresh === true,
        });
        // Тот же ключ уже в работе — не дублируем (poll, повтор после сбоя
        // и forceRefresh проходят всегда). Его данные очищены, когда он ушёл.
        if (
            !isRepeatRequest(options) &&
            !options.forceRefresh &&
            isCurrentKey('report', requestKey) &&
            report.isLoading
        ) {
            return;
        }
        setCurrentKey('report', requestKey);
        // Загрузка — раньше очистки: кто читает стор по действию очистки
        // (награды), видит «грузится», а не «готово, но пусто».
        if (!isRepeatRequest(options)) {
            // Новый запрос — его опросы снова начинаются с частых.
            restartPollPace('report');
            dispatch(reportActions.setLoadingReportStatus(true));
        }
        // Новый ключ: строки и расчёт прежнего периода/состава не должны
        // показываться под новым фильтром — очищаем до ответа. Тот же,
        // уже загруженный ключ («Пересчитать», повторное «Применить»)
        // данные сохраняет.
        if (!isLoadedKey('report', requestKey)) {
            forgetLoadedKey('report');
            dispatch(reportActions.clearReportData());
        }

        // В Битрикс — исторически проверенный формат dd.MM.yyyy c
        // эксклюзивной верхней границей (+1 день): lists.element.get не
        // понимает ISO (инцидент 2026-07-30). Бэк нормализует его в те же
        // ISO-ключи, что и requestKey выше.
        const bitrixDates = modifyDateToReportRequest(from, to);

        const reportRequest = {
            domain: app.domain,
            filters: {
                dateFrom: bitrixDates.from,
                dateTo: bitrixDates.to,
                userIds: users.map(u => String(u.ID)),
                departament: users,
                userFieldId: '',
                dateFieldId: '',
                actionFieldId: '',
                currentActions: {},
            },
            mode: 'queue',
            socketId: safeSocketId(),
            forceRefresh,
            // Отчёт по частям: фронт умеет показывать предварительные цифры
            // (сгенерированный клиент о флаге ещё не знает).
            progressive: true,
        } as unknown as ReportGetRequestDto;

        /** Следующий опрос того же ключа: ждём итог. */
        const pollLater = () =>
            schedulePoll('report', requestKey, () =>
                void dispatch(
                    getReportData({ poll: true, expectedKey: requestKey }),
                ),
            );

        try {
            // Сгенерированный клиент не знает ни partial, ни сведений о расчёте.
            const envelope: KpiReportEnvelope =
                await reportHelper.getReport(reportRequest);
            // Фильтр сменился, пока летел ответ — он устарел.
            if (!isCurrentKey('report', requestKey)) return;

            if (envelope.status === 'queued') {
                // Сервер ответил: стартовая заставка больше не нужна.
                if (!getState().report.isAnswered) {
                    dispatch(reportActions.setReportAnswered());
                }
                pollLater();
                return;
            }
            if (envelope.status === REPORT_PARTIAL_STATUS) {
                // Предварительные цифры: показать и ждать итог — опрос гасит
                // только итог. Опоздавший промежуточный (итог уже пришёл по
                // WS) не показывается, и опрос не нужен.
                noteResponseDelivery(options.poll);
                const awaiting = dispatch(
                    receiveReportPartial({
                        ...envelope,
                        requestKey,
                        data: (envelope.data ?? []) as unknown as ReportData[],
                    }),
                );
                if (awaiting) pollLater();
                return;
            }
            if (envelope.status === 'error') {
                // Ключ помечен упавшим: сам он больше не запросится.
                dispatch(
                    reportActions.setReportFailed(
                        calculationFailure(failedRequest()),
                    ),
                );
                logClient(
                    {
                        title: 'get report data: расчёт упал',
                        level: 'error',
                        context: 'getReportData',
                        message: envelope.message ?? 'Ошибка расчёта отчёта',
                        domain: app.domain,
                        userId: user.ID,
                    },
                    { requestKey },
                );
                return;
            }

            noteResponseDelivery(options.poll);
            dispatch(
                applyReportData(
                    (envelope.data ?? []) as unknown as ReportData[],
                    pickCalculationInfo(envelope),
                ),
            );
            // Планы по дням: готовые планы периода в том же ответе
            dispatch(receiveReportPlans(envelope));
            // Отчёт получен — загружен для этого ключа (ошибка расчёта и
            // сбой запроса сюда не доходят и отметку не ставят).
            markLoadedKey('report', requestKey);
        } catch (error) {
            if (isCurrentKey('report', requestKey)) {
                if (transportFailureStep(options) === 'retry') {
                    // Тот же запрос ещё раз (с тем же forceRefresh), загрузка
                    // продолжается: бэк мог перезапускаться — ему дают
                    // прежний интервал, а не частый опрос.
                    schedulePoll(
                        'report',
                        requestKey,
                        () =>
                            void dispatch(
                                getReportData({
                                    ...options,
                                    forceRefresh,
                                    transportRetry: true,
                                    expectedKey: requestKey,
                                }),
                            ),
                        REPORT_FLOW_POLL_INTERVAL_MS,
                    );
                } else {
                    dispatch(
                        reportActions.setReportFailed(
                            transportFailure(failedRequest()),
                        ),
                    );
                }
            }
            logClient(
                {
                    title: 'get report data',
                    level: 'error',
                    context: 'getReportData',
                    message: 'Ошибка загрузки отчёта',
                    domain: app.domain,
                    userId: user.ID,
                },
                { error: error instanceof Error ? error.message : error },
            );
        }
    };

/**
 * Сохранение фильтра в формате v2 (structural selection) на новый бэк.
 * Кнопка видна только при открытой панели, поэтому при открытом черновике
 * сохраняются его значения (период, сотрудники, действия), иначе —
 * действующий фильтр (см. selectFilterValuesToSave). Формат запроса — в
 * buildSaveFilterDto (legacyUserIds заполняется всегда).
 * Возвращает true при успешном сохранении — UI показывает «Сохранено»
 * только по факту, а не по клику.
 */
export const saveFilter =
    () => async (dispatch: AppDispatch, getState: () => RootState) => {
        const state = getState();
        const { app, department, report } = state;
        const user = app.bitrix.user;
        // В режиме «Смотреть как…» сохранение запрещено — иначе суперюзер
        // перезатёр бы фильтр просматриваемого (кнопка скрыта, гард —
        // вторая линия обороны).
        if (!user || app.viewAs.user || report.isFilterLoading) return false;

        dispatch(reportActions.setFilterLoadingStatus(true));
        try {
            const values = selectFilterValuesToSave(state);
            const dto = buildSaveFilterDto(
                { domain: app.domain, userId: Number(user.ID) },
                values,
                department.departments,
                isPortalColumnsSet(
                    values.actionCodes,
                    report.defaultActions,
                    report.actions.items,
                ),
            );
            await filterHelper.save(dto);
            return true;
        } catch (error) {
            logClient(
                {
                    title: 'save filter',
                    level: 'error',
                    context: 'saveFilter',
                    message: 'Не удалось сохранить фильтр',
                    domain: app.domain,
                    userId: user.ID,
                },
                { error: error instanceof Error ? error.message : error },
            );
            return false;
        } finally {
            dispatch(reportActions.setFilterLoadingStatus(false));
        }
    };
