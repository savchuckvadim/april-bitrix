import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { getCallingStatistics } from './calling-statistics-flow-thunk';
import { activeReportDataNeeds } from './report-data-demand';
import { getReportData } from './report-flow-thunks';

/**
 * Кнопка «Повторить» после ошибки загрузки: заново запрашивает те нужные
 * сейчас источники (нужды вкладки плюс заявки вне её), запрос по которым
 * упал. С forceRefresh: бэк держит конверт ошибки в кэше (~2 мин) и без
 * флага вернул бы ту же ошибку. Загруженные и загружающиеся источники не
 * трогаются. Фильтр не меняется.
 */
export const retryFailedReportData =
    () => (dispatch: AppDispatch, getState: () => RootState) => {
        const { reportType, report, callingStatistics } = getState();
        const needs = activeReportDataNeeds(reportType.current);
        if (needs.events && report.isFailed) {
            void dispatch(getReportData({ forceRefresh: true }));
        }
        if (needs.callings && callingStatistics.isFailed) {
            void dispatch(getCallingStatistics({ forceRefresh: true }));
        }
    };
