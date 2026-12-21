import { describe, expect, it } from 'vitest';
import {
    clearPayLinkState,
    payLinkStateOf,
    setPayLinkState,
    submittingPayLinkIds,
    type PayLinkStates,
} from '../invoice-pay-link-state.util';

const failed = { submitting: false, error: { code: null, text: 'Отказ' }, warnings: [] };

describe('исход выдачи ссылки по счетам', () => {
    it('ответ по счёту A не виден в окне счёта B', () => {
        let states: PayLinkStates = {};
        states = setPayLinkState(states, 'a', { submitting: true, error: null, warnings: [] });
        states = setPayLinkState(states, 'a', { submitting: false, error: null, warnings: ['предупреждение A'] });
        expect(payLinkStateOf(states, 'b')).toEqual({ submitting: false, error: null, warnings: [] });
        expect(payLinkStateOf(states, 'a').warnings).toEqual(['предупреждение A']);
        expect(payLinkStateOf(states, null).error).toBeNull();
    });

    it('идущий запрос одного счёта не сбрасывается повторным открытием другого', () => {
        let states: PayLinkStates = {};
        states = setPayLinkState(states, 'a', { submitting: true, error: null, warnings: [] });
        states = setPayLinkState(states, 'b', failed);
        states = clearPayLinkState(states, 'b');
        expect(payLinkStateOf(states, 'a').submitting).toBe(true);
        expect(payLinkStateOf(states, 'b').error).toBeNull();
        // идущий запрос при повторном открытии своего окна тоже остаётся
        expect(clearPayLinkState(states, 'a')).toBe(states);
    });

    it('занятые счета: только те, по которым запрос идёт', () => {
        const states: PayLinkStates = {
            a: { submitting: true, error: null, warnings: [] },
            b: failed,
        };
        expect([...submittingPayLinkIds(states)]).toEqual(['a']);
    });
});
