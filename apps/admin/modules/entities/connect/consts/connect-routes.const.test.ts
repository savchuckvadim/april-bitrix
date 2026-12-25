import { describe, expect, it } from 'vitest';
import { connectNewHref, connectPortalHref } from './connect-routes.const';

describe('адреса раздела «Подключение»', () => {
    it('новое подключение: пустое и с организацией', () => {
        expect(connectNewHref()).toBe('/connect/new');
        expect(connectNewHref(7)).toBe('/connect/new?clientId=7');
    });

    it('мастер: с шагом и без', () => {
        expect(connectPortalHref(42)).toBe('/connect/portal/42');
        expect(connectPortalHref(42, 'owner')).toBe(
            '/connect/portal/42?step=owner',
        );
    });
});
