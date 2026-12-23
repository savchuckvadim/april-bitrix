import type { RTableAction, RTableProps } from '@workspace/april-ui';
import {
    eventLabelKey,
    type IndicatorLabeler,
} from '@/modules/shared/lib/indicator-labels';
import type { Filter, ReportData } from '../model/types/report/report-type';

/*
 * Колонки, которые ещё считаются (предварительные цифры отчёта по частям,
 * поле `pending` ответа): их число не показывается — ни в таблице, ни в
 * итоге, графиках, рейтингах и CSV. Строки отчёта отдаются без них, а
 * таблицы событий дописывают их ячейками «…» — ноль там был бы неправдой.
 */

/** Вид ячейки колонки без числа: что в ней написано и подсказка. */
export interface ReportPendingCellView {
    readonly display: string;
    readonly tooltip: string;
}

/** Ячейка колонки, которая ещё считается: «…» вместо числа. */
export const REPORT_PENDING_CELL = {
    display: '…',
    tooltip: 'Ещё считается — число появится, когда расчёт закончится',
} as const satisfies ReportPendingCellView;

/**
 * Ячейка колонки, которую так и не досчитали: итог не пришёл (расчёт упал,
 * опрос остановлен), число само не появится — «—» и подсказка про
 * «Повторить», а не обещание «ещё считается».
 */
export const REPORT_NOT_COUNTED_CELL = {
    display: '—',
    tooltip: 'Не посчитано — нажмите «Повторить» над отчётом',
} as const satisfies ReportPendingCellView;

/** Вид ячеек без числа: итог ещё ждём или он не пришёл (запрос упал). */
export const resolvePendingCell = (isFailed: boolean): ReportPendingCellView =>
    isFailed ? REPORT_NOT_COUNTED_CELL : REPORT_PENDING_CELL;

/** Строки без колонок, которые ещё считаются, и сами эти колонки. */
export interface ReportPendingSplit {
    /** Строки отчёта без ещё не посчитанных колонок. */
    report: ReportData[];
    /** Ещё не посчитанные колонки — в порядке первой строки. */
    pendingColumns: Filter[];
}

/**
 * Отделить колонки, которые ещё считаются, от посчитанных. Колонку нашли
 * в первой строке — она уходит из всех строк (у всех строк одни колонки).
 * Нечего отделять — строки те же (тот же массив).
 */
export const splitPendingColumns = (
    report: ReportData[],
    pending: readonly string[],
): ReportPendingSplit => {
    if (!pending.length) return { report, pendingColumns: [] };
    const codes = new Set(pending);
    const pendingColumns = (report[0]?.kpi ?? [])
        .filter(kpi => codes.has(kpi.action.innerCode))
        .map(kpi => kpi.action);
    if (!pendingColumns.length) return { report, pendingColumns };
    return {
        report: report.map(row => ({
            ...row,
            kpi: row.kpi.filter(kpi => !codes.has(kpi.action.innerCode)),
        })),
        pendingColumns,
    };
};

/** Ячейка колонки, которая ещё считается («…») или так и не посчитана («—»). */
const pendingCell = (
    column: Filter,
    name: string,
    cell: ReportPendingCellView,
): RTableAction => ({
    name,
    code: column.innerCode,
    value: 0,
    display: cell.display,
    tooltip: cell.tooltip,
});

/**
 * Таблица событий с ещё не посчитанными колонками в конце строк: ячейки
 * «…». Такие колонки — последние в отчёте («Просрочено (задачи)» всегда
 * последняя), поэтому место у них то же, что будет в итоге.
 */
export const appendPendingCells = (
    table: RTableProps,
    pendingColumns: readonly Filter[],
    cell: ReportPendingCellView = REPORT_PENDING_CELL,
): RTableProps => {
    if (!pendingColumns.length) return table;
    return {
        ...table,
        data: table.data.map(row => ({
            ...row,
            actions: [
                ...row.actions,
                ...pendingColumns.map(column =>
                    pendingCell(column, column.name || 'Unknown', cell),
                ),
            ],
        })),
    };
};

/** Итог ещё не посчитанных колонок: «…», подписи — как у итога (свои названия). */
export const pendingTotalColumns = (
    pendingColumns: readonly Filter[],
    labelOf: IndicatorLabeler,
    cell: ReportPendingCellView = REPORT_PENDING_CELL,
): RTableAction[] =>
    pendingColumns.map(column =>
        pendingCell(
            column,
            labelOf(eventLabelKey(column.innerCode), column.name || 'Unknown'),
            cell,
        ),
    );
