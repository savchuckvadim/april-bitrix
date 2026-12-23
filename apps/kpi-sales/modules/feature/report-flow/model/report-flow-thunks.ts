import {
    KpiReportGetResponseDto,
    ReportGetRequestDto,
    SavedReportFilterDto,
} from '@workspace/nest-kpi-report-sales-api';
import {
    pickCalculationInfo,
    type CalculationInfo,
    type WithCalculationInfo,
} from '@/modules/shared/lib/calculation-info/calculation-info';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { logClient } from '@/modules/app/lib/helper/logClient';
import {
    departmentActions,
    resolveSavedSelection,
} from '@/modules/entities/department';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    EReportDateMode,
    Filter,
    FilterInnerCode,
    ReportDateType,
} from '@/modules/entities/report';
import { modifyDateToReportRequest } from '@/modules/entities/report';
import { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import { ReportHelper } from '@/modules/entities/report/lib/api/report-helper';
import { ReportFilterHelper } from '@/modules/entities/report/lib/api/filter-helper';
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
import { takeSavedFilter } from './saved-filter-request';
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

        let saved: SavedReportFilterDto | null = null;
        try {
            // Запрос обычно уже ушёл вместе со структурой (saved-filter-request).
            saved = await takeSavedFilter(app.domain, Number(user.ID), () =>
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

        dispatch(
            reportActions.setSavedFilter(
                (saved?.actions as FilterInnerCode[] | undefined) ?? null,
            ),
        );
    };

/**
 * Применение готовых данных KPI-отчёта к слайсам (общая точка для ответа
 * поллинга и WS-события kpi-report:done). Сведения о расчёте (дата, период
 * закрыт) пишутся вместе с данными; не переданы — прежние очищаются.
 */
export const applyReportData =
    (data: ReportData[], calculation: CalculationInfo | null = null) =>
    (dispatch: AppDispatch, getState: () => RootState) => {
        const report = getState().report;
        dispatch(
            reportActions.setFetchedReport({
                report: data,
                dateFieldId: '',
                actionFieldId: '',
                calculation,
            }),
        );

        if (data.length) {
            const stateFilter = report.filter?.length ? report.filter : null;
            const rememberFilter = report.savedFilter?.length
                ? report.savedFilter
                : null;
            const filter = data[0]?.kpi.map(
                kpiItem => kpiItem.action,
            ) as Array<Filter>;
            const currentFilter = stateFilter || rememberFilter;

            dispatch(
                reportActions.setFetchedActions({
                    actions: filter,
                    currentFilter,
                }),
            );
            dispatch(
                reportActions.setFetchedFilter({
                    filter,
                    currentFilter,
                }),
            );
        }
        dispatch(reportActions.setLoadingReportStatus(false));
    };

/**
 * Загрузка KPI-отчёта по текущему выбору сотрудников и датам.
 *
 * Режим очереди (mode=queue): мгновенный конверт {status,...}; queued →
 * поллинг раз в 7с + WS kpi-report:done. Смена фильтра БОЛЬШЕ НЕ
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
        } as unknown as ReportGetRequestDto;

        try {
            // Сгенерированный клиент о сведениях расчёта ещё не знает.
            const envelope: WithCalculationInfo<KpiReportGetResponseDto> =
                await reportHelper.getReport(reportRequest);
            // Фильтр сменился, пока летел ответ — он устарел.
            if (!isCurrentKey('report', requestKey)) return;

            if (envelope.status === 'queued') {
                schedulePoll('report', requestKey, () =>
                    void dispatch(
                        getReportData({ poll: true, expectedKey: requestKey }),
                    ),
                );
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
                    // продолжается: бэк мог перезапускаться.
                    schedulePoll('report', requestKey, () =>
                        void dispatch(
                            getReportData({
                                ...options,
                                forceRefresh,
                                transportRetry: true,
                                expectedKey: requestKey,
                            }),
                        ),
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
            const dto = buildSaveFilterDto(
                { domain: app.domain, userId: Number(user.ID) },
                selectFilterValuesToSave(state),
                department.departments,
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
