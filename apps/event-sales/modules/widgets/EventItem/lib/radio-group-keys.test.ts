import { describe, expect, it } from 'vitest';
import { nextRadioIndex, radioTabStop } from './radio-group-keys';

describe('клавиатура группы радиокнопок', () => {
    it('в Tab-порядке выбранная, без выбора — первая', () => {
        expect(radioTabStop(2, 4)).toBe(2);
        expect(radioTabStop(-1, 4)).toBe(0);
        expect(radioTabStop(7, 4)).toBe(0);
    });

    it('вправо и вниз — следующая, по кругу', () => {
        expect(nextRadioIndex('ArrowRight', 0, 3)).toBe(1);
        expect(nextRadioIndex('ArrowDown', 2, 3)).toBe(0);
    });

    it('влево и вверх — предыдущая, по кругу', () => {
        expect(nextRadioIndex('ArrowLeft', 1, 3)).toBe(0);
        expect(nextRadioIndex('ArrowUp', 0, 3)).toBe(2);
    });

    it('Home / End — первая и последняя', () => {
        expect(nextRadioIndex('Home', 2, 3)).toBe(0);
        expect(nextRadioIndex('End', 0, 3)).toBe(2);
    });

    it('ничего не выбрано — стрелка считает от первой', () => {
        expect(nextRadioIndex('ArrowRight', -1, 3)).toBe(1);
    });

    it('чужие клавиши и пустая группа не перехватываются', () => {
        expect(nextRadioIndex('Tab', 0, 3)).toBeNull();
        expect(nextRadioIndex('Enter', 0, 3)).toBeNull();
        expect(nextRadioIndex('ArrowRight', 0, 0)).toBeNull();
    });
});
