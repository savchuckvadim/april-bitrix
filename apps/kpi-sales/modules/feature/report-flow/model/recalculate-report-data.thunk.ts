import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { getCallingStatistics } from './calling-statistics-flow-thunk';
import { activeReportDataNeeds } from './report-data-demand';
import { getReportData } from './report-flow-thunks';

/**
 * Кнопка «Пересчитать»: запрашивает заново, минуя сохранённый на сервере
 * расчёт (forceRefresh), те источники, что нужны сейчас — нужды текущей
 * вкладки плюс заявки потребителей вне вкладки (activeReportDataNeeds, как
 * у «Применить»). Вкладке без нужд не запрашивает ничего. Пока идёт расчёт,
 * страница показывает обычную загрузку: запросы сами её включают.
 *
 * Фильтр не меняется — запрашивается тот же период и те же сотрудники.
 *
 * Пока запрос нового периода после стрелок запланирован (пауза ~400 мс),
 * пересчёт не уходит: сведения о расчёте ещё от прежнего периода, а запрос
 * нового периода уйдёт сам по таймеру (кнопки в это окно нет — вторая линия).
 */
export const recalculateReportData =
    () => (dispatch: AppDispatch, getState: () => RootState) => {
        const { report, reportType } = getState();
        if (report.isPeriodRequestScheduled) return;
        const needs = activeReportDataNeeds(reportType.current);
        if (needs.events) void dispatch(getReportData({ forceRefresh: true }));
        if (needs.callings) {
            void dispatch(getCallingStatistics({ forceRefresh: true }));
        }
    };
