import type {
    ReportTablePersonalSettings,
    ReportTablePortalDefaults,
    ReportTableViewSettings,
} from '../consts/report-table-view.consts';

/**
 * Действующий вид таблиц: личный выбор сотрудника главнее вида портала по
 * умолчанию; где сотрудник не выбирал (null) — как у портала. Иконки и
 * заливка — только личные.
 */
export const resolveReportTableView = (
    personal: ReportTablePersonalSettings,
    portal: ReportTablePortalDefaults,
): ReportTableViewSettings => ({
    headerMode: personal.header ?? portal.headerMode,
    groups: personal.groups ?? portal.groups,
    icons: personal.icons,
    filled: personal.filled,
});

/** Сотрудник выбрал свою шапку или группы (есть что вернуть к виду портала). */
export const hasPersonalTableView = (
    personal: Pick<ReportTablePersonalSettings, 'header' | 'groups'>,
): boolean => personal.header !== null || personal.groups !== null;
