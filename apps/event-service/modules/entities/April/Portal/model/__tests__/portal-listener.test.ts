import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BXCompany, BXUser } from '@workspace/bx';
import { configurePortalSource, portalAPI } from '@workspace/pbx';
import { appActions } from '@/modules/app/model/slice/AppSlice';
import { setupStore } from '@/modules/app/model/store';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';

const contactItemsGet = vi.hoisted(() => vi.fn());
const getList = vi.hoisted(() => vi.fn());

vi.mock('@workspace/bitrix', async importOriginal => ({
    ...(await importOriginal<object>()),
    Bitrix: {
        getService: () => ({
            company: { contactItemsGet },
            contact: { getList },
        }),
    },
}));

const DOMAIN = 'test.example.com';

const openApp = () => {
    const store = setupStore();
    store.dispatch(
        appActions.setAppData({
            domain: DOMAIN,
            user: { ID: 7 } as BXUser,
            company: { ID: 77 } as BXCompany,
            deal: null,
            task: null,
            placement: { placement: 'COMPANY', options: { ID: 77 } },
            display: { mode: APP_DISPLAY_MODE.PUBLIC, isDetailTab: false },
        }),
    );
    return store;
};

describe('данные портала не загрузились', () => {
    beforeEach(() => {
        configurePortalSource(() => Promise.reject(new Error('offline')));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        contactItemsGet.mockResolvedValue([{ CONTACT_ID: 15 }]);
        getList.mockResolvedValue({ result: [{ ID: '15', NAME: 'Анна' }] });
    });
    afterEach(() => {
        configurePortalSource(null);
        vi.restoreAllMocks();
    });

    it('контакты компании всё равно загружаются', async () => {
        const store = openApp();

        await store.dispatch(
            portalAPI.endpoints.fetchPortal.initiate({ domain: DOMAIN }),
        );

        await vi.waitFor(() =>
            expect(store.getState().contact.status).toBe('ready'),
        );
        expect(contactItemsGet).toHaveBeenCalledWith(77);
        expect(store.getState().contact.contacts).toEqual([
            { ID: '15', NAME: 'Анна', fields: [] },
        ]);
    });
});
