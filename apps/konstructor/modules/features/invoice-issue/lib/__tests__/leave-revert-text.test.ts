import { describe, expect, it } from 'vitest';
import { leaveRevertText } from '../leave-revert-text.util';

describe('тост при уходе с формы счёта', () => {
    it('вместе с правками вернулся поставщик: тост его называет', () => {
        expect(leaveRevertText('Гарант-Сервис')).toBe(
            'Правки формы не сохранены. Поставщик сделки снова «Гарант-Сервис»',
        );
    });

    it('поставщик прежний: говорим только о правках', () => {
        expect(leaveRevertText(null)).toBe('Правки формы не сохранены');
    });
});
