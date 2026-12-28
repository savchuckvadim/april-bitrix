import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { format } from 'date-fns';
import {
    Filter,
    FilterInnerCode,
    KPIAction,
    ReportData,
    ReportDate,
    EReportDateMode,
    ReportDateType,
    ReportDetalization,
    ReportPeriod,
} from './types/report/report-type';
import type { ReportProvisional } from './types/report/report-provisional.type';
import type { CalculationInfo } from '@/modules/shared/lib/calculation-info/calculation-info';
import type { ReportLoadFailure } from '@/modules/shared/lib/report-load-failure/report-load-failure';
// Прямой путь к слайсу, не барель: барель отделов тянет thunks и хуки.
import { departmentActions } from '@/modules/entities/department/model/department-slice';
import { writePeriodDate, writePeriodMode } from '../lib/date-util';

export type ReportState = typeof initialState;

const getInitialDate = () => {
    const currentDate = new Date();
    const firstDayOfMonthDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1,
    );
    const first = format(firstDayOfMonthDate, 'yyyy-MM-dd') as string;
    const current = format(currentDate, 'yyyy-MM-dd') as string;
    return { first, current };
};

/** Начальный период: с первого числа месяца по сегодня, «Диапазон». */
const getInitialPeriod = (): ReportPeriod => ({
    [ReportDateType.FROM]: getInitialDate().first,
    [ReportDateType.TO]: getInitialDate().current,
    mode: EReportDateMode.RANGE,
});

/**
 * Показанный период := период фильтра (листание стрелками сброшено).
 * Опорной даты у периода фильтра нет.
 */
const showFilterPeriod = (state: ReportState): void => {
    state.date[ReportDateType.FROM] = state.filterPeriod[ReportDateType.FROM];
    state.date[ReportDateType.TO] = state.filterPeriod[ReportDateType.TO];
    state.date.mode = state.filterPeriod.mode;
    delete state.date.anchor;
};

const initialState = {
    data: null,
    filter: [] as Array<FilterInnerCode>,
    /**
     * Действия, с которыми открывается отчёт: из сохранённого фильтра, а без
     * него — колонки портала по умолчанию. null — нет ни того ни другого.
     */
    savedFilter: null as Array<FilterInnerCode> | null,
    /**
     * Колонки портала по умолчанию («Настройки отчёта»); пусто — все. По ним
     * «Сохранить фильтр» понимает, выбирал ли сотрудник колонки сам.
     */
    defaultActions: [] as Array<FilterInnerCode>,
    /**
     * Сохранённый фильтр для ТЕКУЩЕЙ структуры отделов применён (выбор
     * сотрудников окончательный) — даже если фильтра нет или он не
     * загрузился. Отличает «ещё грузится» от «применён, пусто»: savedFilter
     * в обоих случаях null. Новая структура (вход, «Смотреть как…»)
     * сбрасывает отметку — её выбор по умолчанию ещё не окончательный.
     */
    savedFilterApplied: false as boolean,
    isFilterLoading: false as boolean,
    actions: {
        items: [] as Array<Filter>,
        current: [] as Array<Filter>,
    },
    // calling: {
    //     items: null as ReportCallingData[] | null,
    //     isFetched: false,
    //     isLoading: false as boolean,
    // },
    /**
     * ПОКАЗАННЫЙ период — его читают запросы, таблицы, планы, выгрузка:
     * период фильтра или пролистанный от него стрелками в шапке
     * (setShownPeriod). Режим — всегда режим фильтра.
     */
    date: {
        ...getInitialPeriod(),
        inProcess: false as boolean,
    } as ReportDate,
    /**
     * Период ФИЛЬТРА — «что открывать по умолчанию»: режим (день / неделя /
     * месяц — всегда текущие) или «Диапазон» с датами. Его показывает
     * панель фильтров и сохраняет «Сохранить фильтр»; пролистанные даты
     * сюда не попадают. Даты быстрого режима — на момент записи, для
     * расчётов период берётся на сегодня (resolveFilterPeriod).
     */
    filterPeriod: getInitialPeriod(),
    report: [] as Array<ReportData>,
    /**
     * Сведения о расчёте событий (когда рассчитаны, период закрыт). null —
     * сервер их не прислал: период открытый или сервер старый.
     */
    calculation: null as CalculationInfo | null,
    /**
     * На экране предварительные цифры (промежуточный ответ отчёта по
     * частям): итог ещё считается. null — цифры окончательные, из снимка
     * браузера или их нет. Снимается итогом и запросом нового ключа.
     */
    provisional: null as ReportProvisional | null,
    /**
     * Сервер уже отвечал на запрос событий с открытия страницы: «в
     * очереди», цифрами или ошибкой. До первого ответа каркас держит
     * заставку, потом — никогда (блоки показывают своё состояние).
     */
    isAnswered: false as boolean,
    detalization: {
        report: null as ReportData | null,
        action: null as KPIAction | null,
    } as ReportDetalization,
    isFetched: false as boolean,
    isLoading: false as boolean,
    /**
     * Запрос событий по действующему ключу не удался (ошибка расчёта или
     * сбой запроса). Пока отметка стоит, загрузка «по необходимости» этот
     * ключ не повторяет — только явное действие («Повторить», «Применить»,
     * «Пересчитать», смена фильтра). Снимается новым запросом и данными.
     * null — не падал. Вид ошибки решает, нужен ли повтору forceRefresh, а
     * keepsData — остались ли на экране данные этого же ключа (см.
     * ReportLoadFailure).
     */
    failure: null as ReportLoadFailure | null,
    /**
     * Запрос данных нового периода запланирован (стрелки быстрых периодов:
     * подпись сменилась сразу, запрос уйдёт после паузы в нажатиях). Данные
     * в сторе в это время — от прежнего периода, показывать их нельзя.
     * Отдельно от isLoading: тот служит проверке на дубль в getReportData.
     */
    isPeriodRequestScheduled: false as boolean,
    isInitialized: false as boolean,
    currentReportItem: 0 as number,
    currentGroup: 0 as number,
    /**
     * Цепочка загрузки отложена: структура отделов (или сохранённый фильтр)
     * пришла на странице без отчёта (/calls). Доведётся при переходе в отчёт.
     */
    chainDeferred: false as boolean,
};

const reportSlice = createSlice({
    name: 'report',
    initialState,
    reducers: {
        setFetchedReport: (
            state: ReportState,
            action: PayloadAction<{
                report: Array<ReportData>;
                dateFieldId: string;
                actionFieldId: string;
                /**
                 * Сведения о расчёте из ответа. Не переданы — прежние
                 * очищаются: они относились к другим данным.
                 */
                calculation?: CalculationInfo | null;
                /**
                 * Цифры предварительные (промежуточный ответ): итог ещё
                 * считается. Не переданы — цифры окончательные.
                 */
                provisional?: ReportProvisional | null;
            }>,
        ) => {

            state.report = action.payload.report;
            state.calculation = action.payload.calculation ?? null;
            state.provisional = action.payload.provisional ?? null;

            state.isFetched = true;
            state.isAnswered = true;
            state.isLoading = false;
            state.failure = null;
        },
        /**
         * Сервер ответил «в очереди»: цифр ещё нет, но заставка больше не
         * нужна — блоки покажут «считаем…».
         */
        setReportAnswered: (state: ReportState) => {
            state.isAnswered = true;
        },
        /**
         * Запрошен новый ключ (период/сотрудники): строки, сведения о
         * расчёте и пометка предварительных цифр относятся к прежнему и до
         * ответа не показываются. isFetched, isAnswered и список действий не
         * трогаются: «ответ был» и выбор действий переживают перезапрос. Уже
         * пустые строки не заменяются — повторная очистка (поллинг) не
         * перерисовывает потребителей. Отметка ошибки относилась к прежнему
         * запросу и тоже снимается.
         */
        clearReportData: (state: ReportState) => {
            if (state.report.length) state.report = [];
            state.calculation = null;
            state.provisional = null;
            state.failure = null;
        },
        setUserReport: (
            state: ReportState,
            action: PayloadAction<ReportData>,
        ) => {
            const isUpdated = state.report.some(
                report => report.user.ID === action.payload.user.ID,
            );
            if (isUpdated) {
                state.report = state.report.map(report =>
                    report.user.ID === action.payload.user.ID
                        ? action.payload
                        : report,
                );
            } else {
                state.report.push(action.payload);
            }
        },
        setFetchedFilter: (
            state: ReportState,
            action: PayloadAction<{
                filter: Array<Filter>;
                currentFilter: Array<FilterInnerCode> | null;
            }>,
        ) => {
            state.filter =
                action.payload.currentFilter &&
                    action.payload.currentFilter.length
                    ? action.payload.currentFilter
                    : action.payload.filter.map(f => f.innerCode);
        },
        setFilterLoadingStatus: (
            state: ReportState,
            action: PayloadAction<boolean>,
        ) => {
            state.isFilterLoading = action.payload;
        },
        /** Колонки портала по умолчанию — из ответа ручки фильтра. */
        setDefaultActions: (
            state: ReportState,
            action: PayloadAction<Array<FilterInnerCode>>,
        ) => {
            state.defaultActions = action.payload;
        },
        /**
         * Сохранённый фильтр применён (даже если null) — триггер для
         * listener-цепочки «фильтр применён → загрузка отчёта».
         */
        setSavedFilter: (
            state: ReportState,
            action: PayloadAction<Array<FilterInnerCode> | null>,
        ) => {
            state.savedFilter = action.payload;
            state.savedFilterApplied = true;
        },
        setCurrentFilter: (
            state: ReportState,
            action: PayloadAction<FilterInnerCode>,
        ) => {
            const isNeedCut = state.filter.includes(action.payload);
            state.filter = isNeedCut
                ? state.filter.filter(f => f !== action.payload)
                : [...state.filter, action.payload];
        },
        setFetchedActions: (
            state: ReportState,
            action: PayloadAction<{
                actions: Array<Filter>;
                currentFilter: Array<FilterInnerCode> | null;
            }>,
        ) => {
            const current =
                action.payload.currentFilter &&
                    action.payload.currentFilter.length
                    ? action.payload.actions.filter(act =>
                        action.payload.currentFilter?.includes(act.innerCode),
                    )
                    : action.payload.actions;

            state.actions = {
                ...state.actions,
                items: action.payload.actions,
                current,
            };
            // state.detalization.action = action.payload.actions.length ? action.payload.actions[0] : null;
        },
        // setActionDetalizationCurrent: (state, action: PayloadAction<KPIAction>) => {
        //     state.detalization.action = action.payload;
        // },
        // setReportDetalizationCurrent: (state, action: PayloadAction<ReportData | null>) => {
        //     // state.detalization.report = action.payload;
        // },
        /** Одна дата периода фильтра; листание сбрасывается. */
        setChangedDate: (
            state: ReportState,
            action: PayloadAction<{
                typeOfDate: ReportDateType;
                value: string;
            }>,
        ) => {
            writePeriodDate(
                state.filterPeriod,
                action.payload.typeOfDate,
                action.payload.value,
            );
            showFilterPeriod(state);
        },
        /** Режим периода фильтра (быстрый — текущий период); листание сбрасывается. */
        setChangedDateMode: (
            state: ReportState,
            action: PayloadAction<{
                mode: EReportDateMode;
            }>,
        ) => {
            writePeriodMode(state.filterPeriod, action.payload.mode);
            showFilterPeriod(state);
        },
        /**
         * Период ФИЛЬТРА целиком одним действием («Применить», режим в
         * шапке, сохранённый фильтр при входе, «К текущему») — показанный
         * становится тем же, листание сбрасывается. Диапазон — обе даты как
         * после setChangedDate; быстрые режимы (день/неделя/месяц) — всегда
         * ТЕКУЩИЙ период, как в setChangedDateMode: from/to и опорная дата
         * из payload игнорируются (иначе режим «уплывал» бы назад).
         */
        setPeriod: (
            state: ReportState,
            action: PayloadAction<ReportPeriod>,
        ) => {
            const { mode, from, to } = action.payload;
            if (mode === EReportDateMode.RANGE) {
                writePeriodDate(state.filterPeriod, ReportDateType.FROM, from);
                writePeriodDate(state.filterPeriod, ReportDateType.TO, to);
                state.filterPeriod.mode = mode;
            } else {
                writePeriodMode(state.filterPeriod, mode);
            }
            showFilterPeriod(state);
        },
        /**
         * Только ПОКАЗАННЫЙ период (стрелки в шапке): фильтр не меняется.
         * Быстрый режим — период, в который попадает опорная дата (нет —
         * начало периода из payload); диапазон — обе даты.
         */
        setShownPeriod: (
            state: ReportState,
            action: PayloadAction<ReportPeriod>,
        ) => {
            const { mode, from, to, anchor } = action.payload;
            if (mode === EReportDateMode.RANGE) {
                writePeriodDate(state.date, ReportDateType.FROM, from);
                writePeriodDate(state.date, ReportDateType.TO, to);
                state.date.mode = mode;
                delete state.date.anchor;
                return;
            }
            writePeriodMode(state.date, mode, anchor || from);
        },
        setCurrentActions: (
            state: ReportState,
            action: PayloadAction<Array<Filter>>,
        ) => {
            state.actions.current = action.payload;
        },
        /**
         * Набор действий целиком одним действием (перенос из черновика
         * фильтра): filter и actions.current согласованы — результат тот же,
         * что дала бы серия переключений thunk'ом setCurrentActions. Коды без
         * соответствующего действия в actions.items остаются только в filter.
         */
        setActionsSelection: (
            state: ReportState,
            action: PayloadAction<Array<FilterInnerCode>>,
        ) => {
            const codes = [...new Set(action.payload)];
            state.filter = codes;
            state.actions.current = codes.flatMap(code =>
                state.actions.items.filter(item => item.innerCode === code),
            );
        },
        /** Загрузка событий; начало нового запроса снимает отметку ошибки. */
        setLoadingReportStatus: (
            state: ReportState,
            action: PayloadAction<boolean>,
        ) => {
            state.isLoading = action.payload;
            if (action.payload) state.failure = null;
        },
        /**
         * Запрос по действующему ключу не удался — см. failure. Показанные
         * предварительные цифры остаются с пометкой (provisional): итога нет,
         * и выдавать их за окончательные нельзя.
         */
        setReportFailed: (
            state: ReportState,
            action: PayloadAction<ReportLoadFailure>,
        ) => {
            state.isLoading = false;
            state.isAnswered = true;
            state.failure = action.payload;
        },
        /** См. isPeriodRequestScheduled. */
        setPeriodRequestScheduled: (
            state: ReportState,
            action: PayloadAction<boolean>,
        ) => {
            state.isPeriodRequestScheduled = action.payload;
        },
        setFetchedReportStatus: (
            state: ReportState,
            action: PayloadAction<boolean>,
        ) => {
            state.isFetched = action.payload;
        },
        /** Отложить (true) или снять отметку (false) — см. chainDeferred. */
        setChainDeferred: (
            state: ReportState,
            action: PayloadAction<boolean>,
        ) => {
            state.chainDeferred = action.payload;
        },
        // setIsLoadingCallings: (state: ReportState, action: PayloadAction<boolean>) => {
        //     state.calling.isLoading = action.payload;
        // },
        // setFetchedCallings: (state: ReportState, action: PayloadAction<ReportCallingData[] | null>) => {
        //     state.calling.items = action.payload;
        //     state.calling.isFetched = true;
        // },
        setCurrentReportItem: (
            state: ReportState,
            action: PayloadAction<number>,
        ) => {
            state.currentReportItem = action.payload;
        },
        setCurrentGroup: (
            state: ReportState,
            action: PayloadAction<number>,
        ) => {
            state.currentGroup = action.payload;
        },
    },
    extraReducers: builder => {
        // В том же действии, что и выбор по умолчанию: между структурой и
        // её сохранённым фильтром нет момента со старой отметкой.
        builder.addCase(departmentActions.setStructure, state => {
            state.savedFilterApplied = false;
        });
    },
});

export const reportActions = reportSlice.actions;
export default reportSlice.reducer;
