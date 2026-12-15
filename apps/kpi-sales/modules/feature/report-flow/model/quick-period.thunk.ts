import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportPeriod } from '@/modules/entities/report/model/types/report/report-type';
import { readActivePeriod } from '../lib/filter-draft.util';
import { reportFilterDraftActions } from './filter-draft/report-filter-draft.slice';
import { requestActiveReportData } from './request-active-report-data.thunk';

/**
 * Быстрый период из шапки отчёта («День / Неделя / Месяц», стрелки):
 * применяется сразу, тем же путём, что «Применить», — период переходит в
 * действующий фильтр и данные вкладки запрашиваются заново. Остальной
 * фильтр не меняется. Открытая панель фильтров получает тот же период в
 * черновик, иначе её «Применить» вернуло бы прежний.
 */
export const applyQuickPeriod =
    (period: ReportPeriod) =>
    (dispatch: AppDispatch, getState: () => RootState) => {
        dispatch(reportActions.setPeriod(period));
        if (getState().reportFilterDraft.isOpen) {
            dispatch(
                reportFilterDraftActions.periodReplaced(
                    readActivePeriod(getState().report),
                ),
            );
        }
        dispatch(requestActiveReportData());
    };
