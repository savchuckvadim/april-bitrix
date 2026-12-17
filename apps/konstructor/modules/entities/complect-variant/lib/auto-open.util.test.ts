import { describe, expect, it } from 'vitest';
import { pickEntryCandidate } from './auto-open.util';

describe('pickEntryCandidate', () => {
    it('подсказка из списка — кандидат', () => {
        expect(pickEntryCandidate([1, 2], 2)).toBe(2);
    });

    it('подсказки нет, вариант один — он кандидат', () => {
        expect(pickEntryCandidate([5], null)).toBe(5);
    });

    it('подсказка указывает на вариант, которого нет, вариантов несколько — нет кандидата', () => {
        expect(pickEntryCandidate([1, 2], 9)).toBeNull();
    });

    it('несколько вариантов без подсказки — нет кандидата', () => {
        expect(pickEntryCandidate([1, 2], null)).toBeNull();
    });

    it('вариантов нет — нет кандидата', () => {
        expect(pickEntryCandidate([], null)).toBeNull();
    });
});
