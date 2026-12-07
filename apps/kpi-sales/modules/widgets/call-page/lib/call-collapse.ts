/**
 * Длинные списки раскладки «от цели» сначала короткие: первые несколько
 * элементов, остальное — по кнопке «ещё N». Чистые функции.
 */

/** Сколько причин главного прокола видно сразу. */
export const CALL_GOAL_CAUSES_SHOWN = 2;

/** Сколько плашек «не сделано» в карточке бейджей видно сразу. */
export const CALL_BADGES_NOT_DONE_SHOWN = 4;

export interface CollapsedList<Item> {
    /** Что видно до нажатия «ещё N» — в исходном порядке. */
    shown: Item[];
    /** Что спрятано до нажатия, в исходном порядке; пусто — кнопки нет. */
    hidden: Item[];
}

/**
 * Первые `limit` элементов, подпадающих под `counts`, плюс все, что под него
 * не подпадают (они не прячутся), — порядок исходный. Без `counts`
 * считаются все: просто первые `limit`.
 */
export function collapseList<Item>(
    items: readonly Item[],
    limit: number,
    counts: (item: Item) => boolean = () => true,
): CollapsedList<Item> {
    const shown: Item[] = [];
    const hidden: Item[] = [];
    let counted = 0;
    for (const item of items) {
        if (!counts(item)) {
            shown.push(item);
        } else if (counted < limit) {
            counted += 1;
            shown.push(item);
        } else {
            hidden.push(item);
        }
    }
    return { shown, hidden };
}
