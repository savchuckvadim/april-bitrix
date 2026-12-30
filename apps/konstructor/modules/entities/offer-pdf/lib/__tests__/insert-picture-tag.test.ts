import { describe, expect, it } from 'vitest';
import { insertPictureTag, pictureTagFits } from '../insert-picture-tag.util';

/** Текст с курсором на месте «|» */
const insertAt = (marked: string, tag = '[подарок]') => {
    const caret = marked.indexOf('|');
    const { text, caret: next } = insertPictureTag(marked.replace('|', ''), caret, tag);
    return `${text.slice(0, next)}|${text.slice(next)}`;
};

describe('картинка на месте курсора', () => {
    it('пустое поле: тег и пробел, чтобы печатать дальше', () => {
        expect(insertAt('|')).toBe('[подарок] |');
    });

    it('между словами: по пробелу с каждой стороны', () => {
        expect(insertAt('Месяц|в подарок')).toBe('Месяц [подарок] |в подарок');
    });

    it('пробел уже стоит: второй не появляется', () => {
        expect(insertAt('Месяц |в подарок')).toBe('Месяц [подарок] |в подарок');
        expect(insertAt('Месяц| в подарок')).toBe('Месяц [подарок]| в подарок');
    });

    it('перед знаком препинания и концом строки пробела нет', () => {
        expect(insertAt('Месяц в подарок|!')).toBe('Месяц в подарок [подарок]|!');
        expect(insertAt('Первая строка|\nвторая')).toBe('Первая строка [подарок]|\nвторая');
    });

    it('в начале строки и после открывающей кавычки тег стоит вплотную', () => {
        expect(insertAt('Первая\n|вторая')).toBe('Первая\n[подарок] |вторая');
        expect(insertAt('Акция «|Месяц»')).toBe('Акция «[подарок] |Месяц»');
    });

    it('две картинки подряд разделены пробелом', () => {
        expect(insertAt('[ракета]|', '[огонь]')).toBe('[ракета] [огонь] |');
    });
});

describe('помещается ли тег в поле', () => {
    it('место считается вместе с пробелами вокруг тега', () => {
        expect(pictureTagFits('а'.repeat(89), '[подарок]', 100)).toBe(true);
        expect(pictureTagFits('а'.repeat(90), '[подарок]', 100)).toBe(false);
    });

    it('вставка не длиннее обещанного', () => {
        const text = 'а'.repeat(89);
        expect(insertPictureTag(text, 40, '[подарок]').text).toHaveLength(100);
    });
});
