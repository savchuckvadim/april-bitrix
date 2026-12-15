import type { RootState } from '@/modules/app/model/store';
import type { DigestMetricCode } from '@/modules/entities/digest/lib/digest-catalog';
import type { ReportTableViewSettings } from '@/modules/feature/report-table-view/consts/report-table-view.consts';

/** «Разборы звонков»: бейджи и пункты методики, добавленные в панель (id). */
export const selectCallsListExtraBadges = (state: RootState): string[] =>
    state.uiSettings.callsListExtraBadges;

/** «Дайджест»: скрытые колонки таблицы «По сотрудникам». */
export const selectDigestHiddenColumns = (state: RootState): DigestMetricCode[] =>
    state.uiSettings.digestHiddenColumns;

/** Таблицы отчёта: вид шапки, свои иконки и подсвеченные колонки. */
export const selectReportTableView = (state: RootState): ReportTableViewSettings =>
    state.uiSettings.reportTable;
