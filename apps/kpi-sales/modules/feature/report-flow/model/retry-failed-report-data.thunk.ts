import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { getCallingStatistics } from './calling-statistics-flow-thunk';
import { activeReportDataNeeds } from './report-data-demand';
import { getReportData } from './report-flow-thunks';

/**
 * Кнопка «Повторить» после ошибки загрузки: заново запрашивает те нужные
 * сейчас источники (нужды вкладки плюс заявки вне её), запрос по которым
 * упал. forceRefresh решает сам запрос (resolveForceRefresh): после ошибки
 * расчёта — с флагом (бэк держит конверт ошибки ~2 мин), после сбоя
 * транспорта — без (готовый кэш закрытых месяцев не выбрасывается).
 * Загруженные и загружающиеся источники не трогаются. Фильтр не меняется.
 *
 * Пока запрос нового периода после стрелок запланирован (~400 мс), повтор не
 * уходит: ошибка относится к прежнему периоду, а период в сторе уже новый —
 * запрос ушёл бы не по тому периоду (как и «Пересчитать» в это окно).
 */
export const retryFailedReportData =
    () => (dispatch: AppDispatch, getState: () => RootState) => {
        const { reportType, report, callingStatistics } = getState();
        if (report.isPeriodRequestScheduled) return;
        const needs = activeReportDataNeeds(reportType.current);
        if (needs.events && report.failure) void dispatch(getReportData());
        if (needs.callings && callingStatistics.failure) {
            void dispatch(getCallingStatistics());
        }
    };
