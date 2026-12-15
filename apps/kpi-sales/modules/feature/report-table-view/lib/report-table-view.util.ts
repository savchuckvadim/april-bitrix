import type { RTableAction, RTableRow } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import type { TableView } from '@/modules/shared/lib/table-decorators';
import {
    REPORT_COLUMN_FILL_CELL_CLASS,
    REPORT_COLUMN_FILL_HEADER_CLASS,
    REPORT_TABLE_HEADER_MODE,
    type ReportTableViewSettings,
} from '../consts/report-table-view.consts';
import { buildReportColumnGroups } from './report-column-groups.util';
import { reportColumnKey } from './report-column-spec.util';

/**
 * Вид таблицы отчёта по личным настройкам: закреплённые первый столбец и
 * шапка — всегда; группы колонок — где таблице они нужны; компактная
 * плотность — при коротких названиях или иконках; заливка — у отмеченных
 * колонок (класс ячейки и шапки поверх своего, например планового).
 * Содержимое шапки (короткое название, иконка) добавляет хук — ему нужен
 * компонент.
 */

export interface ReportTableViewOptions {
    /** Двухуровневая шапка с группами колонок. */
    groups: boolean;
}

const fillAction = (action: RTableAction): RTableAction => ({
    ...action,
    cellClassName: cn(action.cellClassName, REPORT_COLUMN_FILL_CELL_CLASS),
    headerClassName: cn(
        action.headerClassName,
        REPORT_COLUMN_FILL_HEADER_CLASS,
    ),
});

/** Строки с заливкой отмеченных колонок; входные строки не меняются. */
export const withFilledColumns = (
    rows: readonly RTableRow[],
    filled: readonly string[],
): RTableRow[] => {
    if (filled.length === 0) return [...rows];
    const keys = new Set(filled);
    return rows.map(row => ({
        ...row,
        actions: row.actions.map(action =>
            action.code !== undefined && keys.has(reportColumnKey(action.code))
                ? fillAction(action)
                : action,
        ),
    }));
};

export const applyReportTableView = (
    rows: readonly RTableRow[],
    settings: ReportTableViewSettings,
    options: ReportTableViewOptions,
): TableView => {
    const columnGroups = options.groups
        ? buildReportColumnGroups(rows[0]?.actions ?? [])
        : [];
    const compact = settings.headerMode !== REPORT_TABLE_HEADER_MODE.full;
    return {
        rows: withFilledColumns(rows, settings.filled),
        layout: {
            stickyFirstColumn: true,
            stickyHeader: true,
            ...(compact ? { density: 'compact' as const } : {}),
            ...(columnGroups.length > 0 ? { columnGroups } : {}),
        },
    };
};
