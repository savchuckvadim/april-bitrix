import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { getCallingStatistics } from './calling-statistics-flow-thunk';
import { activeReportDataNeeds } from './report-data-demand';
import { getReportData } from './report-flow-thunks';

/**
 * Запросить события и звонки по действующему фильтру — только то, что
 * нужно текущей вкладке или заявлено потребителем вне вкладки
 * (activeReportDataNeeds). Общий хвост «Применить» и быстрых периодов.
 */
export const requestActiveReportData =
    () => (dispatch: AppDispatch, getState: () => RootState) => {
        const needs = activeReportDataNeeds(getState().reportType.current);
        if (needs.events) void dispatch(getReportData());
        if (needs.callings) void dispatch(getCallingStatistics());
    };
