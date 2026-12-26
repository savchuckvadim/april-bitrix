import { describe, expect, it } from 'vitest';
import { scrollShift } from './scroll-shift';

const MENU = { top: 100, bottom: 700 };

describe('scrollShift', () => {
    it.each([
        ['видна целиком', { top: 300, bottom: 332 }, 0],
        ['вплотную к верхнему краю', { top: 100, bottom: 132 }, 0],
        ['вплотную к нижнему краю', { top: 668, bottom: 700 }, 0],
        ['ниже видимой части', { top: 900, bottom: 932 }, 232],
        ['выше видимой части', { top: 40, bottom: 72 }, -60],
        ['видна наполовину', { top: 684, bottom: 716 }, 16],
    ])('ссылка %s', (_name, link, shift) => {
        expect(scrollShift(MENU, link)).toBe(shift);
    });
});
