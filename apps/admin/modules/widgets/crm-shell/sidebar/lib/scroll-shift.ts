/** Верхний и нижний край на экране, px. */
export interface VerticalEdges {
    top: number;
    bottom: number;
}

/**
 * На сколько прокрутить меню, чтобы ссылка стала видна целиком: вверх —
 * отрицательное число, вниз — положительное, 0 — уже видна.
 */
export const scrollShift = (
    menu: VerticalEdges,
    link: VerticalEdges,
): number => {
    if (link.top < menu.top) return link.top - menu.top;
    if (link.bottom > menu.bottom) return link.bottom - menu.bottom;
    return 0;
};
