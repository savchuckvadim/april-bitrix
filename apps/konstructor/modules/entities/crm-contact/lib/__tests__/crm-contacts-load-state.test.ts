import { describe, expect, it } from 'vitest';
import { crmContactsLoadState } from '../crm-contacts-load-state.util';

describe('crmContactsLoadState', () => {
    it('слепка портала нет: загрузка не началась и считается идущей', () => {
        expect(crmContactsLoadState(false, 'idle')).toBe('loading');
        expect(crmContactsLoadState(false, 'ready')).toBe('loading');
        expect(crmContactsLoadState(false, 'error')).toBe('loading');
    });

    it('слепок есть: ещё не читали и читаем сейчас — загрузка', () => {
        expect(crmContactsLoadState(true, 'idle')).toBe('loading');
        expect(crmContactsLoadState(true, 'loading')).toBe('loading');
    });

    it('отказ и готовность', () => {
        expect(crmContactsLoadState(true, 'error')).toBe('failed');
        expect(crmContactsLoadState(true, 'ready')).toBe('ready');
    });
});
