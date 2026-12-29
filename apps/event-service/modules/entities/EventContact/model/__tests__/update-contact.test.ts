import { beforeEach, describe, expect, it, vi } from 'vitest';
import { portalActions, type Portal } from '@workspace/pbx';
import { setupStore } from '@/modules/app/model/store';
import { getContactDraft, type ContactDraft } from '../../lib/contact-edit';
import { EV_CONTACT_TYPE } from '../../type/event-contact-type';
import type { PBXContactStateItem } from '../../type/pbx-contact-type';
import { eventContactActions } from '../EventContactSlice';
import { updateContact } from '../update-contact';

const update = vi.hoisted(() => vi.fn());
const get = vi.hoisted(() => vi.fn());

vi.mock('@workspace/bitrix', async importOriginal => ({
    ...(await importOriginal<object>()),
    Bitrix: { getService: () => ({ contact: { update, get } }) },
}));
vi.mock('@/modules/entities/April/Portal', () => ({
    portalListener: () => undefined,
}));

const ANNA: PBXContactStateItem = {
    ID: 15,
    NAME: 'Анна',
    POST: 'Бухгалтер',
    PHONE: [{ ID: '71', VALUE_TYPE: 'WORK', VALUE: '+79001112233' }],
    fields: [],
};
const PETR: PBXContactStateItem = {
    ID: 16,
    NAME: 'Пётр',
    POST: 'Директор',
    fields: [],
};

/** Анна выбрана и в отчёте, и в плане, Пётр есть только в списке. */
const openForm = () => {
    const store = setupStore();
    store.dispatch(portalActions.setPortal({ portal: {} as Portal }));
    store.dispatch(
        eventContactActions.setFetchedContacts({ contacts: [ANNA, PETR] }),
    );
    Object.values(EV_CONTACT_TYPE).forEach(type =>
        store.dispatch(
            eventContactActions.setCurrentContact({ type, contactId: ANNA.ID }),
        ),
    );
    return {
        getState: () => store.getState().contact,
        save: (contact: PBXContactStateItem, change: Partial<ContactDraft>) =>
            store.dispatch(
                updateContact(contact, {
                    ...getContactDraft(contact),
                    ...change,
                }),
            ),
    };
};

describe('сохранение правки контакта', () => {
    beforeEach(() => {
        update.mockReset().mockResolvedValue({ result: true });
        get.mockReset();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('на портал — только изменённое; новое имя в списке, отчёте и плане', async () => {
        const { getState, save } = openForm();
        get.mockResolvedValue({ result: { ...ANNA, NAME: 'Анна Смирнова' } });

        expect(await save(ANNA, { NAME: 'Анна Смирнова' })).toBe('');

        expect(update).toHaveBeenCalledExactlyOnceWith(15, {
            NAME: 'Анна Смирнова',
        });
        const { contacts, current } = getState();
        expect(contacts.map(({ NAME }) => NAME)).toEqual([
            'Анна Смирнова',
            'Пётр',
        ]);
        expect(current.report.NAME).toBe('Анна Смирнова');
        expect(current.plan.NAME).toBe('Анна Смирнова');
    });

    it('ничего не поменяли — запроса нет', async () => {
        expect(await openForm().save(ANNA, {})).toBe('');
        expect(update).not.toHaveBeenCalled();
        expect(get).not.toHaveBeenCalled();
    });

    it.each([
        ['связь пропала', () => update.mockRejectedValue(new Error('Network'))],
        ['портал не подтвердил', () => update.mockResolvedValue(null)],
    ])('%s — в окне ошибка, в форме прежний контакт', async (_name, fail) => {
        const { getState, save } = openForm();
        const before = getState();
        fail();

        expect(await save(ANNA, { NAME: 'Ольга' })).toContain(
            'Контакт не сохранён',
        );

        expect(getState()).toBe(before);
        expect(get).not.toHaveBeenCalled();
    });

    it('нет прав на контакт — сказано прямо', async () => {
        update.mockRejectedValue({ code: 'ACCESS_DENIED' });
        expect(await openForm().save(ANNA, { NAME: 'Ольга' })).toContain(
            'нет прав',
        );
    });

    it('сохранилось, но не перечиталось — в форме то, что ввели', async () => {
        const { getState, save } = openForm();
        get.mockRejectedValue(new Error('Network'));

        expect(await save(ANNA, { NAME: 'Ольга' })).toBe('');
        expect(getState().current.report).toEqual({ ...ANNA, NAME: 'Ольга' });
    });

    it('добавленный телефон второй раз правится по ID, а не двоится', async () => {
        const { getState, save } = openForm();
        const PHONE = [{ ID: '90', VALUE_TYPE: 'WORK', VALUE: '+79005556677' }];
        get.mockResolvedValue({ result: { ...PETR, PHONE } });

        await save(PETR, { PHONE: '+79005556677' });
        await save(getState().contacts[1], { PHONE: '+79008889900' });

        expect(update.mock.calls).toEqual([
            [16, { PHONE: [{ VALUE: '+79005556677' }] }],
            [16, { PHONE: [{ ...PHONE[0], VALUE: '+79008889900' }] }],
        ]);
    });
});
