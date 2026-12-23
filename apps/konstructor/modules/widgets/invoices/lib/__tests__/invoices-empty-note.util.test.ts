import { describe, expect, it } from 'vitest';
import { invoicesEmptyNote } from '../invoices-empty-note.util';

describe('подсказка, когда фильтры отсекли все счета', () => {
    it('только «Текущий вариант» — прежний текст про варианты', () => {
        expect(invoicesEmptyNote({ scope: 'current', isProviderFiltered: false })).toContain('Переключите на «Все»');
    });

    it('выбран поставщик в текущем варианте — подсказка про оба фильтра', () => {
        const note = invoicesEmptyNote({ scope: 'current', isProviderFiltered: true });
        expect(note).toContain('этого поставщика');
        expect(note).toContain('всех поставщиков');
    });

    it('выбран поставщик при «Все» — подсказка про поставщика', () => {
        expect(invoicesEmptyNote({ scope: 'all', isProviderFiltered: true })).toContain('Выберите всех поставщиков');
    });
});
