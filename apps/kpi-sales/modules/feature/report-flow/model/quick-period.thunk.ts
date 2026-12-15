import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportPeriod } from '@/modules/entities/report/model/types/report/report-type';
import { readActivePeriod } from '../lib/filter-draft.util';
import { reportFilterDraftActions } from './filter-draft/report-filter-draft.slice';
import { requestActiveReportData } from './request-active-report-data.thunk';

interface ApplyQuickPeriodOptions {
    /**
     * Запрос отчёта — через столько миллисекунд; новый вызов до срока
     * отменяет прежний (стрелки: несколько нажатий — один запрос). 0 или нет
     * — сразу.
     */
    delayMs?: number;
}

/** Отложенный запрос данных после стрелок; новый быстрый период его отменяет. */
let pendingRequest: ReturnType<typeof setTimeout> | null = null;

const cancelPendingRequest = (): void => {
    if (pendingRequest !== null) clearTimeout(pendingRequest);
    pendingRequest = null;
};

/**
 * Запросить данные по действующему фильтру и снять отметку «запрос
 * запланирован». Порядок важен: запрос синхронно очищает данные прежнего
 * ключа и включает загрузку, отметка снимается после — иначе между ними
 * каркас успел бы показать строки прежнего периода.
 */
const sendRequest = (dispatch: AppDispatch): void => {
    dispatch(requestActiveReportData());
    dispatch(reportActions.setPeriodRequestScheduled(false));
};

/**
 * Быстрый период из шапки отчёта («День / Неделя / Месяц», стрелки):
 * период сразу переходит в действующий фильтр (подпись меняется сразу), а
 * данные вкладки запрашиваются тем же путём, что «Применить» — сразу или с
 * задержкой. Остальной фильтр не меняется. Открытая панель фильтров
 * получает тот же период в черновик, иначе её «Применить» вернуло бы
 * прежний.
 *
 * Пока запрос с задержкой не ушёл, в сторе стоит отметка «запрос периода
 * запланирован» (report.isPeriodRequestScheduled): данные в это время — от
 * прежнего периода, и каркас страницы их не показывает. Снимается при
 * отправке запроса; отмена таймера новым быстрым периодом либо отправляет
 * запрос сразу, либо ставит новый таймер с той же отметкой.
 */
export const applyQuickPeriod =
    (period: ReportPeriod, { delayMs = 0 }: ApplyQuickPeriodOptions = {}) =>
    (dispatch: AppDispatch, getState: () => RootState) => {
        dispatch(reportActions.setPeriod(period));
        if (getState().reportFilterDraft.isOpen) {
            dispatch(
                reportFilterDraftActions.periodReplaced(
                    readActivePeriod(getState().report),
                ),
            );
        }
        cancelPendingRequest();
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
