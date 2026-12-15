import type { RootState } from '@/modules/app/model/store';
import type { DigestMetricCode } from '@/modules/entities/digest/lib/digest-catalog';
import type { ReportTablePersonalSettings } from '@/modules/feature/report-table-view/consts/report-table-view.consts';

/** «Разборы звонков»: бейджи и пункты методики, добавленные в панель (id). */
export const selectCallsListExtraBadges = (state: RootState): string[] =>
    state.uiSettings.callsListExtraBadges;

/** «Дайджест»: скрытые колонки таблицы «По сотрудникам». */
export const selectDigestHiddenColumns = (state: RootState): DigestMetricCode[] =>
    state.uiSettings.digestHiddenColumns;

/**
 * Таблицы отчёта — личный выбор сотрудника: шапка и группы (null — как у
 * портала), свои иконки и подсвеченные колонки. Действующий вид —
 * selectReportTableView фичи report-table-view.
 */
export const selectReportTablePersonal = (
    state: RootState,
): ReportTablePersonalSettings => state.uiSettings.reportTable;
