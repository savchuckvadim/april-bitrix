// Вид таблиц KPI-отчёта: закреплённые имя и шапка, группы колонок по кодам,
// компактная шапка (короткие названия или иконки) и заливка колонок — по
// личным настройкам сотрудника (блоб UI-настроек). Таблицы получают
// декоратор вида параметром (useReportTableView), страница настроек —
// чтение и запись настроек (useReportTableSettings).
export { useReportTableView } from './hooks/use-report-table-view';
export { useReportTableSettings } from './hooks/use-report-table-settings';
export {
    REPORT_COLUMN_ICON_CODES,
    REPORT_TABLE_HEADER_MODE,
    REPORT_TABLE_HEADER_MODES,
    isReportColumnIconCode,
} from './consts/report-table-view.consts';
export type {
    ReportColumnIconCode,
    ReportTableHeaderMode,
    ReportTableViewSettings,
} from './consts/report-table-view.consts';
export {
    REPORT_COLUMN_ICON_LABELS,
    REPORT_TABLE_HEADER_MODE_LABELS,
} from './consts/report-table-view.texts';
export { REPORT_COLUMN_ICONS } from './ui/report-column-icons';
export { defaultIconOfKey } from './lib/report-column-spec.util';
