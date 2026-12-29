import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { portalAPI } from '@workspace/pbx';
// Источник карты задаёт сам api-provider, как в приложении.
import '@/components/api-provider';
import { setupStore } from '@/modules/app/model/store';

const getParts = vi.hoisted(() => vi.fn());

vi.mock('@workspace/nest-event-service-api', async importOriginal => ({
    ...(await importOriginal<object>()),
    getFrontPortal: () => ({ frontPortalGetPortalParts: getParts }),
}));

const DOMAIN = 'test.example.com';
const PORTAL = {
    bitrixDeal: { bitrixfields: [{ code: 'contract_start' }] },
    contact: { bitrixfields: [] },
};
const laravel = vi.fn();

const loadPortal = async () => {
    const store = setupStore();
    const result = await store.dispatch(
        portalAPI.endpoints.fetchPortal.initiate({ domain: DOMAIN }),
    );
    return { result, portal: store.getState().portal.portal };
};

describe('карта портала', () => {
    beforeEach(() => {
        vi.stubGlobal('fetch', laravel);
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        getParts.mockReset();
    });

    it('приходит с бэка отдела сервиса: только сделка и контакт', async () => {
        getParts.mockResolvedValue(PORTAL);

        const { portal } = await loadPortal();

        expect(getParts).toHaveBeenCalledWith({
            domain: DOMAIN,
            parts: ['bitrixDeal', 'contact'],
        });
        expect(portal).toEqual(PORTAL);
        expect(laravel).not.toHaveBeenCalled();
    });

    it.each([
        ['пустой ответ', () => getParts.mockResolvedValue(null)],
        ['бэк молчит', () => getParts.mockRejectedValue(new Error('offline'))],
    ])('%s — ошибка, а не пустая карта', async (_name, answer) => {
        answer();

        const { result, portal } = await loadPortal();

        expect(result.error).toBeDefined();
        expect(portal).toBeNull();
        expect(laravel).not.toHaveBeenCalled();
    });
});
