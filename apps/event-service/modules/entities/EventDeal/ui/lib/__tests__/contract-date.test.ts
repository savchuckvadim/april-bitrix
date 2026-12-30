import { describe, expect, it } from 'vitest';
import { isYearIncomplete } from '../contract-date';

describe('isYearIncomplete', () => {
    it.each(['0002-12-26', '0020-12-26', '0202-12-26'])(
        'год ещё набирают (%s) — в сделку не пишем',
        date => {
            expect(isYearIncomplete(date)).toBe(true);
        },
    );

    it.each(['2026-12-26', '1999-01-01'])('год набран: %s', date => {
        expect(isYearIncomplete(date)).toBe(false);
    });

    it('стёртая дата проходит: форма должна узнать, что поле пустое', () => {
        expect(isYearIncomplete('')).toBe(false);
    });
});
