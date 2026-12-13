import { describe, expect, it } from 'vitest';
import {
    candidateRemainder,
    defaultShare,
    draftTotal,
    initialDraft,
    parseSum,
    setDraftSum,
    summarizeDraft,
    toAllocations,
    toggleCandidate,
} from '../resolve-draft.util';
import { candidate, payment } from './fixtures';

describe('parseSum', () => {
    it('пробелы, неразрывные пробелы и запятая допустимы', () => {
        expect(parseSum('50 432,50')).toBe(50432.5);
        expect(parseSum('50\u00a0432.5')).toBe(50432.5);
        expect(parseSum('1000')).toBe(1000);
    });

    it('пусто и мусор — null', () => {
        expect(parseSum('')).toBeNull();
        expect(parseSum('  ')).toBeNull();
        expect(parseSum('12abc')).toBeNull();
    });

    it('копейки округляются', () => {
        expect(parseSum('0.105')).toBe(0.11);
    });
});

describe('candidateRemainder', () => {
    it('сумма счёта минус оплаченное, не меньше нуля', () => {
        expect(candidateRemainder(candidate({ sum: 1000, paidSum: 400 }))).toBe(600);
        expect(candidateRemainder(candidate({ sum: 1000, paidSum: null }))).toBe(1000);
        expect(candidateRemainder(candidate({ sum: 1000, paidSum: 1200 }))).toBe(0);
    });
});

describe('defaultShare', () => {
    it('остаток счёта в пределах нераспределённого', () => {
        const pay = payment({ sum: 1000 });
        expect(defaultShare(pay, {}, candidate({ sum: 600 }))).toBe(600);
        expect(defaultShare(pay, {}, candidate({ sum: 5000 }))).toBe(1000);
        expect(defaultShare(pay, { other: '700' }, candidate({ sum: 5000 }))).toBe(300);
    });

    it('оплаченный счёт без остатка получает нераспределённое', () => {
        expect(defaultShare(payment({ sum: 1000 }), {}, candidate({ sum: 500, paidSum: 500 }))).toBe(1000);
    });

    it('платёж уже распределён — сумму вводит менеджер', () => {
        expect(defaultShare(payment({ sum: 1000 }), { other: '1000' }, candidate())).toBeNull();
    });
});

describe('toggleCandidate / setDraftSum', () => {
    const pay = payment({ sum: 1000 });

    it('отметка подставляет сумму по умолчанию, повторная — снимает', () => {
        const first = toggleCandidate(pay, {}, candidate({ id: 'a', sum: 400 }));
        expect(first).toEqual({ a: '400' });
        const second = toggleCandidate(pay, first, candidate({ id: 'b', sum: 5000 }));
        expect(second).toEqual({ a: '400', b: '600' });
        expect(toggleCandidate(pay, second, candidate({ id: 'a' }))).toEqual({ b: '600' });
    });

    it('отменённый счёт не отмечается', () => {
        expect(toggleCandidate(pay, {}, candidate({ id: 'x', status: 'cancelled' }))).toEqual({});
    });

    it('сумма меняется только у отмеченного', () => {
        expect(setDraftSum({ a: '1' }, 'a', '2')).toEqual({ a: '2' });
        expect(setDraftSum({ a: '1' }, 'b', '2')).toEqual({ a: '1' });
    });
});

describe('initialDraft', () => {
    it('единственный подходящий счёт отмечен сразу', () => {
        const pay = payment({
            sum: 1000,
            candidates: [candidate({ id: 'a', sum: 1000 }), candidate({ id: 'x', status: 'cancelled' })],
        });
        expect(initialDraft(pay)).toEqual({ a: '1000' });
    });

    it('несколько подходящих — выбор за менеджером', () => {
        const pay = payment({ candidates: [candidate({ id: 'a' }), candidate({ id: 'b' })] });
        expect(initialDraft(pay)).toEqual({});
    });
});

describe('summarizeDraft / draftTotal', () => {
    const pay = payment({ sum: 1000 });

    it('ничего не отмечено — отправить нельзя', () => {
        expect(summarizeDraft(pay, {})).toMatchObject({ selected: 0, total: 0, left: 1000 });
        expect(summarizeDraft(pay, {}).problem).not.toBeNull();
    });

    it('пустая или нулевая сумма у отмеченного — отправить нельзя', () => {
        const summary = summarizeDraft(pay, { a: '', b: '0', c: '500' });
        expect(summary.invalidIds).toEqual(['a', 'b']);
        expect(summary.problem).not.toBeNull();
        expect(summary.total).toBe(500);
    });

    it('несовпадение с суммой платежа отправку не держит', () => {
        const summary = summarizeDraft(pay, { a: '700', b: '500,5' });
        expect(summary).toMatchObject({ total: 1200.5, left: -200.5, problem: null });
        expect(draftTotal({ a: '0.1', b: '0.2' })).toBe(0.3);
    });
});

describe('toAllocations', () => {
    it('в порядке кандидатов, только отмеченные с корректной суммой', () => {
        const candidates = [candidate({ id: 'a' }), candidate({ id: 'b' }), candidate({ id: 'c' })];
        expect(toAllocations(candidates, { c: '300', a: '700,5', b: '' })).toEqual([
            { invoiceId: 'a', sum: 700.5 },
            { invoiceId: 'c', sum: 300 },
        ]);
    });
});
