import {
    REPORT_MAIN_ROWS,
    REPORT_SLOT,
    REPORT_TOP_ROWS,
    type ReportSlotKey,
    type ReportTopCell,
} from '../data/presentation-report.layout';
import type { CheckPresentationItem } from '../type/check-presentation-type';

/** Ячейка верхнего блока: пункт отчёта или поле клиента («Конкуренты»). */
export type ReportCell =
    | { kind: 'item'; item: CheckPresentationItem }
    | { kind: 'slot'; slot: ReportSlotKey };

/** Строка зеркальных блоков: слева и справа (пустая сторона — null). */
export interface ReportTopRow {
    left: ReportCell | null;
    right: ReportCell | null;
}

/** Раскладка компактной формы (`REPORT_TOP_ROWS`, `REPORT_MAIN_ROWS`). */
export interface ReportLayout {
    top: ReportTopRow[];
    /** Обязательные ряды: два пункта — две колонки, один — во всю ширину. */
    main: CheckPresentationItem[][];
    /** Необязательные пункты вне верхних блоков — под «Ещё». */
    more: CheckPresentationItem[];
}

const SLOT_KEYS: ReadonlySet<string> = new Set(Object.values(REPORT_SLOT));

const isSlotKey = (cell: ReportTopCell): cell is ReportSlotKey =>
    SLOT_KEYS.has(cell);

const byOrder = (a: CheckPresentationItem, b: CheckPresentationItem): number =>
    (a.order ?? 0) - (b.order ?? 0);

/**
 * Пункты формы → места компактной раскладки.
 *
 * Пункта нет на портале — его ячейка пустеет, соседи стоят где стояли;
 * строка без обеих сторон выпадает. Пункт, которого раскладка не знает
 * (набор бэка расширили), не теряется: обязательный встаёт отдельным рядом
 * под основными, необязательный — под «Ещё».
 */
export const buildReportLayout = (
    items: readonly CheckPresentationItem[],
): ReportLayout => {
    const byCode = new Map(items.map(item => [item.code, item]));
    const placed = new Set<string>();

    const cellOf = (cell: ReportTopCell): ReportCell | null => {
        if (isSlotKey(cell)) return { kind: 'slot', slot: cell };
        const item = byCode.get(cell);
        if (!item) return null;
        placed.add(item.code);
        return { kind: 'item', item };
    };

    const top = REPORT_TOP_ROWS.map(row => ({
        left: cellOf(row.left),
        right: cellOf(row.right),
    })).filter(row => row.left || row.right);

    const main = REPORT_MAIN_ROWS.map(row =>
        row
            .map(code => byCode.get(code))
            .filter((item): item is CheckPresentationItem => Boolean(item)),
    ).filter(row => row.length > 0);
    for (const row of main) for (const item of row) placed.add(item.code);

    const rest = [...items]
        .filter(item => !placed.has(item.code))
        .sort(byOrder);

    return {
        top,
        main: [
            ...main,
            ...rest.filter(item => item.required).map(item => [item]),
        ],
        more: rest.filter(item => !item.required),
    };
};
