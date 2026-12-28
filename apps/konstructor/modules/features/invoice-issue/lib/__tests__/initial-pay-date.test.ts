import { describe, expect, it } from 'vitest';
import { initialPayDate } from '../invoice-date.util';

describe('срок оплаты при открытии формы', () => {
    const now = new Date(2026, 11, 28, 15, 0);

    it('дата сделки, которая ещё не прошла, остаётся', () => {
        expect(initialPayDate('2027-01-15', now)).toBe('2027-01-15');
        expect(initialPayDate('2026-12-28', now)).toBe('2026-12-28');
    });

    it('даты нет или она прошла: сегодня плюс пять дней, через границу года', () => {
        expect(initialPayDate('', now)).toBe('2027-01-02');
        expect(initialPayDate('2026-12-01', now)).toBe('2027-01-02');
    });
});
