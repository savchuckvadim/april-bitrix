import { describe, expect, it } from 'vitest';
import { getContractWarning } from '../contract-warning';

describe('getContractWarning', () => {
    it.each([
        [true, true, 'Заполните даты действия договора'],
        [true, false, 'Заполните дату начала договора («с»)'],
        [false, true, 'Заполните дату окончания договора («по»)'],
    ])('нет начала: %s, нет окончания: %s', (noStart, noEnd, text) => {
        expect(getContractWarning(noStart, noEnd)).toBe(text);
    });
});
