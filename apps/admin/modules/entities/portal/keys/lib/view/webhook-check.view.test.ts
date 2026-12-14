import { describe, expect, it } from 'vitest';
import type { WebhookCheck } from '../../model/webhook-check';
import { webhookOwnerText, webhookTone } from './webhook-check.view';

const check = (patch: Partial<WebhookCheck>): WebhookCheck => ({
    status: 'ok',
    message: '',
    masked: 'rest/1/…3456',
    owner: { id: 1, name: 'Иван Петров', isAdmin: true },
    legacy: 'same',
    ...patch,
});

describe('webhook-check.view', () => {
    it('тон: ok — ок, rejected — ошибка, остальное — внимание', () => {
        expect(webhookTone(check({ status: 'ok' }))).toBe('ok');
        expect(webhookTone(check({ status: 'rejected' }))).toBe('fail');
        expect(webhookTone(check({ status: 'not_admin' }))).toBe('warn');
        expect(webhookTone(check({ status: 'not_set' }))).toBe('warn');
    });

    it('владелец вебхука одной строкой', () => {
        expect(webhookOwnerText(check({}))).toBe('Иван Петров (ID 1, администратор)');
        expect(webhookOwnerText(check({ owner: { id: null, name: '', isAdmin: false } }))).toBe(
            'без имени (не администратор)',
        );
        expect(webhookOwnerText(check({ owner: null }))).toBeNull();
    });
});
