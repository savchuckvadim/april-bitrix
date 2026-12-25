import { describe, expect, it } from 'vitest';
import { includesWords } from '../search-words';

describe('includesWords', () => {
    it('слова в любом порядке, регистр и «ё» не важны', () => {
        expect(includesWords('Отчёт по звонкам', 'ЗВОНК отчет')).toBe(true);
        expect(includesWords('Отчет по звонкам', 'отчёт')).toBe(true);
    });

    it('нужны все слова запроса', () => {
        expect(includesWords('Отчёт по звонкам', 'отчёт сделки')).toBe(false);
    });

    it('пустой запрос и лишние пробелы не мешают', () => {
        expect(includesWords('Звонки', '')).toBe(true);
        expect(includesWords('Звонки', '  звонки  ')).toBe(true);
    });
});
