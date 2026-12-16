import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    isShownPeriodShifted,
    shiftShownPeriod,
} from '@/modules/entities/report/lib/period-navigation.util';
import type {
    QuickPeriodMode,
    QuickPeriodStep,
} from '@/modules/entities/report/lib/quick-period.util';
import { readActivePeriod } from '../lib/filter-draft.util';
import { QUICK_PERIOD_REQUEST_DELAY_MS } from '../lib/quick-period.consts';
import { reportFilterDraftActions } from './filter-draft/report-filter-draft.slice';
import { requestActiveReportData } from './request-active-report-data.thunk';

/** Отложенный запрос данных после стрелок; новый выбор периода его отменяет. */
let pendingRequest: ReturnType<typeof setTimeout> | null = null;

const cancelPendingTimer = (): void => {
    if (pendingRequest !== null) clearTimeout(pendingRequest);
    pendingRequest = null;
};

/**
 * Запросить данные по показанному периоду и снять отметку «запрос
 * запланирован». Порядок важен: запрос синхронно очищает данные прежнего
 * ключа и включает загрузку, отметка снимается после — иначе между ними
 * каркас успел бы показать строки прежнего периода.
 */
const sendRequest = (dispatch: AppDispatch): void => {
    dispatch(requestActiveReportData());
    dispatch(reportActions.setPeriodRequestScheduled(false));
};

/**
 * Запрос данных показанного периода: сразу (delayMs 0) или после паузы в
 * нажатиях. Прежний отложенный запрос отменяется в любом случае.
 *
 * Пока запрос с задержкой не ушёл, в сторе стоит отметка «запрос периода
 * запланирован» (report.isPeriodRequestScheduled): данные в это время — от
 * прежнего периода, и каркас страницы их не показывает. Снимается при
 * отправке запроса — по таймеру или сразу, когда период выбрали иначе.
 */
const requestShownPeriod = (dispatch: AppDispatch, delayMs: number): void => {
    cancelPendingTimer();
    if (delayMs <= 0) {
        sendRequest(dispatch);
        return;
    }
    dispatch(reportActions.setPeriodRequestScheduled(true));
    pendingRequest = setTimeout(() => {
        pendingRequest = null;
        sendRequest(dispatch);
    }, delayMs);
};

/**
 * Отменить отложенный запрос стрелок и снять отметку «запрос
 * запланирован»: период уже выбран другим путём («Применить» в фильтре),
 * и его запрос ушёл. Вызывать ПОСЛЕ своего запроса — см. sendRequest.
 */
export const cancelScheduledPeriodRequest = () => (dispatch: AppDispatch) => {
    cancelPendingTimer();
    dispatch(reportActions.setPeriodRequestScheduled(false));
};

/**
 * Режим в шапке отчёта («День / Неделя / Месяц»): всегда ТЕКУЩИЙ период
 * режима, сколько бы раз ни переключали. Режим становится режимом фильтра
 * (это предпочтение — его сохранит «Сохранить фильтр»), листание
 * сбрасывается, данные запрашиваются сразу. Открытая панель фильтров
 * получает тот же период в черновик, иначе её «Применить» вернуло бы
 * прежний. Сотрудники и действия не меняются.
 */
export const selectQuickPeriodMode =
    (mode: QuickPeriodMode) =>
    (dispatch: AppDispatch, getState: () => RootState) => {
        const { date, filterPeriod } = getState().report;
        // Нажали уже выбранный режим на текущем периоде — менять нечего,
        // лишний запрос не нужен (пролистанный — вернётся к текущему).
        if (
            date.mode === mode &&
            !isShownPeriodShifted(date, filterPeriod, new Date())
        ) {
            return;
        }
        dispatch(reportActions.setPeriod({ mode, from: '', to: '' }));
        if (getState().reportFilterDraft.isOpen) {
            dispatch(
                reportFilterDraftActions.periodReplaced(
                    readActivePeriod(getState().report),
                ),
            );
        }
        requestShownPeriod(dispatch, 0);
    };

/**
 * Стрелки в шапке: соседний период показанного — день / неделя / месяц на
 * один такой период, «Диапазон» на свою длину. Меняется только показанный
 * период: фильтр, черновик панели и сохранённый фильтр — нет. Подпись —
 * сразу, запрос — после паузы в нажатиях (несколько нажатий — один
 * запрос). Вперёд за сегодня — ничего не происходит.
 */
export const shiftReportPeriod =
    (step: QuickPeriodStep) =>
    (dispatch: AppDispatch, getState: () => RootState) => {
        const next = shiftShownPeriod(getState().report.date, step, new Date());
        if (!next) return;
        dispatch(reportActions.setShownPeriod(next));
        requestShownPeriod(dispatch, QUICK_PERIOD_REQUEST_DELAY_MS);
    };

/**
 * «К текущему» в шапке и «вернуться к текущему» в панели фильтров:
 * листание сбрасывается — показан период фильтра (день / неделя / месяц —
 * текущий на сегодня, «Диапазон» — его даты), данные запрашиваются сразу.
 * Черновик панели не трогается: он и так показывает период фильтра.
 */
export const returnToFilterPeriod =
    () => (dispatch: AppDispatch, getState: () => RootState) => {
        dispatch(reportActions.setPeriod(getState().report.filterPeriod));
        requestShownPeriod(dispatch, 0);
    };
