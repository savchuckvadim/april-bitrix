import { describe, expect, it } from 'vitest';
import { buildFallbackVariantTitle, buildVariantTitle } from './variant-title.util';

describe('buildVariantTitle', () => {
    it('собирает название из комплекта и поставки', () => {
        expect(
            buildVariantTitle({
                complectName: 'Гарант-Офис',
                supplyName: 'Интернет 1 ОД',
                takenTitles: [],
            }),
        ).toBe('Гарант-Офис · Интернет 1 ОД');
    });

    it('без поставки берёт один комплект', () => {
        expect(
            buildVariantTitle({ complectName: 'Гарант-Офис', takenTitles: [] }),
        ).toBe('Гарант-Офис');
    });

    it('без комплекта и поставки — «Вариант N» по числу уже созданных', () => {
        expect(buildVariantTitle({ takenTitles: [] })).toBe('Вариант 1');
        expect(buildVariantTitle({ complectName: '  ', takenTitles: ['А', 'Б'] })).toBe(
            'Вариант 3',
        );
    });

    it('занятое название получает номер, регистр не важен', () => {
        const input = { complectName: 'Гарант-Офис', supplyName: 'Интернет 1 ОД' };
        expect(
            buildVariantTitle({ ...input, takenTitles: ['гарант-офис · интернет 1 од'] }),
        ).toBe('Гарант-Офис · Интернет 1 ОД (2)');
        expect(
            buildVariantTitle({
                ...input,
                takenTitles: [
                    'Гарант-Офис · Интернет 1 ОД',
                    'Гарант-Офис · Интернет 1 ОД (2)',
                ],
            }),
        ).toBe('Гарант-Офис · Интернет 1 ОД (3)');
    });

    it('число уже созданных вариантов берётся из existingCount, пока названия не загружены', () => {
        expect(buildVariantTitle({ takenTitles: [], existingCount: 2 })).toBe('Вариант 3');
    });

    it('запасное название тоже уникально', () => {
        expect(buildFallbackVariantTitle(['Вариант 2', 'Другой'])).toBe('Вариант 3');
        expect(buildFallbackVariantTitle(['Вариант 1'])).toBe('Вариант 2');
    });
});
