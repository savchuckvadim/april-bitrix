/*
 * Клавиатура группы радиокнопок по ARIA (radiogroup): в Tab-порядке одна
 * кнопка — выбранная, а если ничего не выбрано, первая («roving tabindex»);
 * стрелки двигают выбор по кругу, Home/End — к первой и последней.
 */

/** Индекс кнопки, стоящей в Tab-порядке. */
export const radioTabStop = (selectedIndex: number, count: number): number =>
    selectedIndex >= 0 && selectedIndex < count ? selectedIndex : 0;

/**
 * Куда перейти по клавише; null — клавиша не наша (Tab, Enter, буквы),
 * её не перехватываем.
 */
export const nextRadioIndex = (
    key: string,
    currentIndex: number,
    count: number,
): number | null => {
    if (count <= 0) return null;
    const from = radioTabStop(currentIndex, count);
    switch (key) {
        case 'ArrowRight':
        case 'ArrowDown':
            return (from + 1) % count;
        case 'ArrowLeft':
        case 'ArrowUp':
            return (from - 1 + count) % count;
        case 'Home':
            return 0;
        case 'End':
            return count - 1;
        default:
            return null;
    }
};
