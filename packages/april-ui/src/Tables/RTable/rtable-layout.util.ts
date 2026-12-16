import { cn } from '@workspace/ui/lib/utils';
import {
    RTABLE_COMPACT_CELL_CLASS,
    RTABLE_COMPACT_GROUP_HEAD_CLASS,
    RTABLE_COMPACT_HEAD_CLASS,
    RTABLE_COMPACT_HEADER_TEXT_CLASS,
    RTABLE_GROUP_EDGE_LEFT_CLASS,
    RTABLE_GROUP_EDGE_RIGHT_CLASS,
    RTABLE_GROUP_HEAD_CLASS,
    RTABLE_HEADER_TEXT_CLASS,
    RTABLE_STICKY_FIRST_CELL_CLASS,
    RTABLE_STICKY_HEADER_CLASS,
    RTABLE_STICKY_ROW_HOVER_CLASS,
    RTABLE_STICKY_SCROLL_CLASS,
} from './rtable.classes';
import { RTABLE_STICKY_SCROLL_MIN_ROWS } from './rtable.consts';
import type { RTableColumnGroup, RTableLayoutProps } from './rtable.types';

/**
 * Классы частей таблицы по пропсам вида. Выключенный пропс не даёт ни
 * одного класса (undefined), поэтому разметка без пропсов та же, что была.
 */
export interface RTableLayoutClasses {
    card?: string;
    header?: string;
    /** Первая ячейка шапки («Менеджер»). */
    firstHead?: string;
    /** Ячейка шапки колонки показателя. */
    head?: string;
    /** Текст в шапке колонки показателя. */
    headerText: string;
    /** Подпись группы колонок. */
    groupHead: string;
    /** Ячейка имени в строке. */
    nameCell?: string;
    /** Ячейка значения. */
    valueCell?: string;
}

const join = (...classes: (string | false | undefined)[]): string | undefined =>
    cn(...classes) || undefined;

/**
 * rowCount — строк в таблице: высоту контейнера с закреплённой шапкой
 * ограничиваем, только когда строк много (иначе прокручивать нечего).
 */
export const rtableLayoutClasses = (
    {
        stickyFirstColumn = false,
        stickyHeader = false,
        density = 'default',
    }: RTableLayoutProps,
    rowCount = 0,
): RTableLayoutClasses => {
    const compact = density === 'compact';
    const scrolls = stickyHeader && rowCount > RTABLE_STICKY_SCROLL_MIN_ROWS;
    return {
        card: join(scrolls && RTABLE_STICKY_SCROLL_CLASS),
        header: join(stickyHeader && RTABLE_STICKY_HEADER_CLASS),
        firstHead: join(
            stickyFirstColumn && RTABLE_STICKY_FIRST_CELL_CLASS,
            compact && RTABLE_COMPACT_HEAD_CLASS,
        ),
        head: join(compact && RTABLE_COMPACT_HEAD_CLASS),
        headerText: compact
            ? RTABLE_COMPACT_HEADER_TEXT_CLASS
            : RTABLE_HEADER_TEXT_CLASS,
        groupHead: cn(
            RTABLE_GROUP_HEAD_CLASS,
            compact && RTABLE_COMPACT_GROUP_HEAD_CLASS,
        ),
        nameCell: join(
            stickyFirstColumn && RTABLE_STICKY_FIRST_CELL_CLASS,
            stickyFirstColumn && RTABLE_STICKY_ROW_HOVER_CLASS,
            compact && RTABLE_COMPACT_CELL_CLASS,
        ),
        valueCell: join(compact && RTABLE_COMPACT_CELL_CLASS),
    };
};

/**
 * Группы колонок, годные для двухуровневой шапки: каждая не меньше одной
 * колонки, вместе ровно все колонки, и хотя бы у одной есть подпись. Иначе
 * null — шапка остаётся однострочной (неверные группы не ломают таблицу).
 */
export const resolveColumnGroups = (
    groups: readonly RTableColumnGroup[] | undefined,
    columnCount: number,
): readonly RTableColumnGroup[] | null => {
    if (!groups?.length || columnCount === 0) return null;
    const valid = groups.every(
        group => Number.isInteger(group.span) && group.span >= 1,
    );
    const total = groups.reduce((sum, group) => sum + group.span, 0);
    const labeled = groups.some(group => group.label !== null);
    return valid && total === columnCount && labeled ? groups : null;
};

/** Группа и индекс её первой колонки. */
export interface PlacedColumnGroup {
    group: RTableColumnGroup;
    start: number;
}

/** Группы с позицией первой колонки — для раскладки шапки по строкам. */
export const placeColumnGroups = (
    groups: readonly RTableColumnGroup[],
): PlacedColumnGroup[] => {
    let start = 0;
    return groups.map(group => {
        const placed = { group, start };
        start += group.span;
        return placed;
    });
};

/**
 * Разделители подписи группы в верхней строке шапки: слева — если группа
 * не с первой колонки (у первой колонки уже линия закреплённого «Менеджера»,
 * вторая дала бы двойную), справа — если группа не у правого края таблицы.
 * У соседних групп линии сливаются в одну (border-collapse).
 */
export const groupEdgeClasses = (
    { group, start }: PlacedColumnGroup,
    columnCount: number,
): string | undefined =>
    join(
        start > 0 && RTABLE_GROUP_EDGE_LEFT_CLASS,
        start + group.span < columnCount && RTABLE_GROUP_EDGE_RIGHT_CLASS,
    );
