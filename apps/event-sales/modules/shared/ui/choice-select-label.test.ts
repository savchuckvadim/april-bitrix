import { describe, expect, it } from 'vitest';
import { choiceSelectLabel } from './choice-select-label';

const OPTIONS = [
    { code: 'price', name: 'Дорого' },
    { code: 'time', name: 'Нет времени' },
    { code: 'none', name: 'Нет возражений' },
];

describe('подпись выпадающего множественного выбора', () => {
    it('ничего не выбрано — плейсхолдер', () => {
        expect(choiceSelectLabel(OPTIONS, [], 'Выбрать')).toBe('Выбрать');
    });

    it('выбранные — через запятую в порядке справочника', () => {
        expect(choiceSelectLabel(OPTIONS, ['none', 'price'], 'Выбрать')).toBe(
            'Дорого, Нет возражений',
        );
    });

    it('неизвестный код (вариант убран из справочника) не показывается', () => {
        expect(choiceSelectLabel(OPTIONS, ['gone'], 'Выбрать')).toBe('Выбрать');
    });
});
