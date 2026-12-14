import { describe, expect, it } from 'vitest';
import { canRevertToWebhook, canSwitchToApp, parseCheckFromError } from './auth-mode';
import type { CabinetAuthCheck } from '../../model';

const ready: CabinetAuthCheck = { ready: true, steps: [] };
const notReady: CabinetAuthCheck = { ready: false, steps: [] };
const step = { step: 'token', title: 'Токен', status: 'fail', message: 'Нет токена' };

describe('canSwitchToApp', () => {
    it.each([
        [ready, 'webhook', true],
        [ready, 'auto', true],
        [ready, 'app', false],
        [notReady, 'webhook', false],
        [null, 'webhook', false],
        [ready, undefined, false],
    ] as const)('проверка %j, режим %s → %s', (check, mode, expected) => {
        expect(canSwitchToApp(check, mode)).toBe(expected);
    });
});

describe('canRevertToWebhook', () => {
    it.each([
        ['app', true],
        ['auto', true],
        ['webhook', false],
        [undefined, false],
    ] as const)('режим %s → %s', (mode, expected) => {
        expect(canRevertToWebhook(mode)).toBe(expected);
    });
});

describe('parseCheckFromError', () => {
    it('берёт шаги из 400', () => {
        const error = { response: { status: 400, data: { message: 'x', steps: [step] } } };
        expect(parseCheckFromError(error)).toEqual({ ready: false, steps: [step] });
    });

    it('не 400 — null', () => {
        expect(parseCheckFromError({ response: { status: 500, data: { steps: [step] } } })).toBeNull();
    });

    it('нет шагов или они битые — null', () => {
        expect(parseCheckFromError({ response: { status: 400, data: { message: 'x' } } })).toBeNull();
        expect(parseCheckFromError({ response: { status: 400, data: { steps: [{ step: 1 }] } } })).toBeNull();
        expect(parseCheckFromError(new Error('сеть'))).toBeNull();
        expect(parseCheckFromError(null)).toBeNull();
    });
});
