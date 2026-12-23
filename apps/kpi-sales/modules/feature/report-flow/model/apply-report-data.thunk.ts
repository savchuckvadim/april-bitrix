import type { AppDispatch, RootState } from '@/modules/app/model/store';
import type { CalculationInfo } from '@/modules/shared/lib/calculation-info/calculation-info';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type {
    Filter,
    ReportData,
} from '@/modules/entities/report/model/types/report/report-type';
import type { ReportProvisional } from '@/modules/entities/report/model/types/report/report-provisional.type';

/**
 * Применение данных KPI-отчёта к слайсам (общая точка для ответа запроса,
 * поллинга, WS-событий kpi-report:done и kpi-report:partial и снимка
 * браузера). Сведения о расчёте (дата, период закрыт) пишутся вместе с
 * данными; не переданы — прежние очищаются. provisional — цифры
 * предварительные (промежуточный ответ): итог ещё считается, в снимок
 * браузера они не пишутся.
 */
export const applyReportData =
    (
        data: ReportData[],
        calculation: CalculationInfo | null = null,
        provisional: ReportProvisional | null = null,
    ) =>
    (dispatch: AppDispatch, getState: () => RootState) => {
        const report = getState().report;
        dispatch(
            reportActions.setFetchedReport({
                report: data,
                dateFieldId: '',
                actionFieldId: '',
                calculation,
                provisional,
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
