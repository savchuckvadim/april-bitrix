import { REPORT_COLUMNS } from '../data/presentation-report.layout';
import {
    CheckPresentationFieldType,
    type CheckPresentationItem,
} from '../type/check-presentation-type';

/** Пункт в колонке формы. */
export interface ReportColumnEntry {
    item: CheckPresentationItem;
    /**
     * Место пункта на УЗКОЙ раскладке (CSS `order`, с 0): там обёртки колонок
     * растворяются, и пункты обеих колонок встают одним столбиком в этом
     * порядке.
     */
    narrowOrder: number;
}

/** Колонка формы на широкой раскладке. */
export interface ReportColumn {
    /** Номер колонки слева направо, с 1. */
    id: number;
    /** Пункты сверху вниз; `narrowOrder` внутри колонки растёт. */
    entries: ReportColumnEntry[];
}

const isDate = (item: CheckPresentationItem): boolean =>
    item.type === CheckPresentationFieldType.DATE;

/** Место пункта в шаблоне, с 1: `order` пункта формы — его индекс в наборе бэка. */
const placeOf = (item: CheckPresentationItem): number => (item.order ?? 0) + 1;

/**
 * Ключ общего порядка: место в шаблоне; плановая дата — между пунктом
 * `dateAfterPlace` и следующим за ним.
 */
const sortKeyOf = (item: CheckPresentationItem): number =>
    isDate(item) ? REPORT_COLUMNS.dateAfterPlace + 0.5 : placeOf(item);

/** Колонка пункта, с 0: места шаблона — по очереди, дата — в колонке соседа. */
const columnOf = (item: CheckPresentationItem): number =>
    ((isDate(item) ? REPORT_COLUMNS.dateAfterPlace : placeOf(item)) - 1) %
    REPORT_COLUMNS.count;

/**
 * Пункты формы → колонки широкой раскладки и место каждого на узкой
 * (`REPORT_COLUMNS`).
 *
 * Колонка пункта зависит от его места в ШАБЛОНЕ, а не от того, сколько
 * пунктов дошло до формы: пункта нет на портале (поле не установлено,
 * шаблон короче) — он выпадает из своей колонки, остальные стоят где стояли.
 *
 * Каждая колонка — подпоследовательность узкого порядка, поэтому `order`
 * пунктов не спорит с порядком внутри колонки и на широкой раскладке.
 */
export const splitReportColumns = (
    items: readonly CheckPresentationItem[],
): ReportColumn[] => {
    const entries = [...items]
        .sort((a, b) => sortKeyOf(a) - sortKeyOf(b))
        .map((item, narrowOrder) => ({ item, narrowOrder }));

    return Array.from({ length: REPORT_COLUMNS.count }, (_, index) => ({
        id: index + 1,
        entries: entries.filter(entry => columnOf(entry.item) === index),
    }));
};
