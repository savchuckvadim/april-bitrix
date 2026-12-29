import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BXCompany, BXUser } from '@workspace/bx';
import { appActions } from '@/modules/app/model/slice/AppSlice';
import { setupStore } from '@/modules/app/model/store';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import { departmentActions } from '@/modules/features/Departament/model/DepartmentSlice';
import {
    EV_CONTACT_PROP,
    EV_CONTACT_TYPE,
} from '../../type/event-contact-type';
import { eventContactActions } from '../EventContactSlice';
import { getCompanyContacts, saveCreatedContact } from '../EventContactThunk';

const contactApi = vi.hoisted(() => ({
    set: vi.fn(),
    get: vi.fn(),
    getList: vi.fn(),
}));
const contactItemsGet = vi.hoisted(() => vi.fn());

vi.mock('@workspace/bitrix', async importOriginal => ({
    ...(await importOriginal<object>()),
    Bitrix: {
        getService: () => ({
            contact: contactApi,
            company: { contactItemsGet },
        }),
    },
}));
vi.mock('@/modules/entities/April/Portal', () => ({
    portalListener: () => undefined,
}));

const ME = { ID: 7, NAME: 'Анна' } as BXUser;
const NEW_ID = 501;

const openApp = () => {
    const store = setupStore();
    store.dispatch(
        appActions.setAppData({
            domain: 'test.example.com',
            user: ME,
            company: { ID: 77, TITLE: 'Ромашка' } as BXCompany,
            deal: null,
            task: null,
            placement: { placement: 'COMPANY', options: { ID: 77 } },
            display: { mode: APP_DISPLAY_MODE.PUBLIC, isDetailTab: false },
        }),
    );
    return { store, getContact: () => store.getState().contact };
};

/** Окно нового контакта в отчёте, поля заполнены. */
const openFilledWindow = () => {
    const { store, getContact } = openApp();
    store.dispatch(
        departmentActions.setDefaultParticipants({
            domain: 'test.example.com',
            currentUser: ME,
        }),
    );
    store.dispatch(eventContactActions.openNewContact(EV_CONTACT_TYPE.REPORT));
    const typed = {
        [EV_CONTACT_PROP.NAME]: 'Пётр Иванов',
        [EV_CONTACT_PROP.POST]: 'Юрист',
        [EV_CONTACT_PROP.PHONE]: '8 (900) 000-00-00',
        [EV_CONTACT_PROP.EMAIL]: ' petr@example.com',
    } as const;
    Object.entries(typed).forEach(([prop, value]) =>
        store.dispatch(
            eventContactActions.setNewContactProp({
                prop: prop as keyof typeof typed,
                value,
            }),
        ),
    );
    return {
        getContact,
        save: () => store.dispatch(saveCreatedContact(EV_CONTACT_TYPE.REPORT)),
    };
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('новый контакт', () => {
    it('номер уходит без скобок, контакт встаёт в отчёт, окно закрыто', async () => {
        contactApi.set.mockResolvedValue({ result: NEW_ID });
        contactApi.get.mockResolvedValue({
            result: { ID: NEW_ID, NAME: 'Пётр Иванов' },
        });
        const { save, getContact } = openFilledWindow();

        await save();

        expect(contactApi.set).toHaveBeenCalledExactlyOnceWith({
            NAME: 'Пётр Иванов',
            POST: 'Юрист',
            PHONE: [{ VALUE: '89000000000' }],
            EMAIL: [{ VALUE: 'petr@example.com' }],
            ASSIGNED_BY_ID: ME.ID,
            COMPANY_ID: 77,
        });
        const { current, contacts, creating } = getContact();
        expect(current.report.ID).toBe(NEW_ID);
        expect(current.plan).toBeNull();
        expect(contacts).toHaveLength(1);
        expect(creating.type).toBeNull();
    });

    it('создан, но не перечитан — берём введённое, двойника не заводим', async () => {
        contactApi.set.mockResolvedValue({ result: NEW_ID });
        contactApi.get.mockRejectedValue(new Error('Network Error'));
        const { save, getContact } = openFilledWindow();

        await save();

        const { current, creating } = getContact();
        expect(current.report).toMatchObject({
            ID: NEW_ID,
            NAME: 'Пётр Иванов',
            PHONE: [{ VALUE: '89000000000' }],
        });
        expect(creating.type).toBeNull();
    });

    it('портал отказал — окно и введённое остаются', async () => {
        contactApi.set.mockResolvedValue({ result: null });
        const { save, getContact } = openFilledWindow();

        await save();

        const { current, creating } = getContact();
        expect(current.report).toBeNull();
        expect(creating).toMatchObject({
            type: EV_CONTACT_TYPE.REPORT,
            isSaving: false,
            contact: { NAME: 'Пётр Иванов' },
        });
        expect(creating.error).toContain('Контакт не сохранён');
    });
});

describe('контакты компании', () => {
    const load = async () => {
        const { store, getContact } = openApp();
        expect(getContact().status).toBe('loading');
        await store.dispatch(getCompanyContacts(null));
        return getContact();
    };

    it('у компании их нет — список готов и пуст', async () => {
        contactItemsGet.mockResolvedValue([]);
        const { status, contacts } = await load();
        expect(status).toBe('ready');
        expect(contacts).toEqual([]);
        expect(contactApi.getList).not.toHaveBeenCalled();
    });

    it('не загрузились — форма знает об этом', async () => {
        contactItemsGet.mockRejectedValue(new Error('Network Error'));
        expect((await load()).status).toBe('failed');
    });
});
