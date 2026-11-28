import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    loadSources: vi.fn(),
    listByIds: vi.fn(),
    create: vi.fn(),
    linkToDeal: vi.fn(),
    update: vi.fn(),
}));

vi.mock('../../lib/api/crm-contact-helper', () => ({
    CrmContactHelper: class {
        loadSources = mocks.loadSources;
        listByIds = mocks.listByIds;
        create = mocks.create;
        linkToDeal = mocks.linkToDeal;
        update = mocks.update;
    },
}));

import { crmContactReducer } from '../CrmContactSlice';
import { createCrmContact, fetchCrmContacts, updateCrmContact } from '../CrmContactThunk';
import { blankContactDraft, toTraitFields } from '@workspace/crm-contacts';
import type { PBXField } from '@workspace/pbx';

/** Признак «ЛПР» на портале: три значения, ключ UF_CRM_ORK_LPR. */
const lprField = {
    bitrixCamelId: 'ORK_LPR',
    bitrixId: 'ORK_LPR',
    code: 'ork_is_lpr',
    entity_id: 1,
    id: 1,
    name: 'ОРК ЛПР',
    parent_type: 'contact',
    title: 'ЛПР',
    type: 'enumeration',
    items: [
        { bitrixId: 101, bitrixfield_id: 1, code: 'none', id: 1, name: 'Не решает', title: 'Не решает' },
        { bitrixId: 103, bitrixfield_id: 1, code: 'lpr', id: 2, name: 'ЛПР', title: 'ЛПР' },
    ],
} as PBXField;

interface StoreOptions {
    portal?: boolean;
    dealId?: number | null;
    companyId?: number | null;
}

const createStore = ({ portal = true, dealId = 5, companyId = 7 }: StoreOptions = {}) =>
    configureStore({
        reducer: {
            crmContact: crmContactReducer,
            portal: (state = { current: portal ? { contact: { bitrixfields: [lprField] } } : null }) => state,
            app: (
                state = {
                    dealId,
                    bitrix: { company: companyId ? { ID: String(companyId) } : null, user: { ID: '3' } },
                },
            ) => state,
        },
    });

const run = <T>(store: ReturnType<typeof createStore>, thunk: unknown): Promise<T> =>
    store.dispatch(thunk as never) as unknown as Promise<T>;

/** Сырая строка `crm.contact.list`. */
const row = (id: number, over: Record<string, unknown> = {}) => ({
    ID: String(id),
    NAME: `Имя${id}`,
    LAST_NAME: `Фам${id}`,
    POST: 'Директор',
    PHONE: [{ ID: `p${id}`, VALUE: `+7900000000${id}`, VALUE_TYPE: 'WORK' }],
    EMAIL: [],
    UF_CRM_ORK_LPR: '103',
    ...over,
});

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('fetchCrmContacts', () => {
    it('сливает сделку и компанию, читает контакты с признаками и помечает источник', async () => {
        mocks.loadSources.mockResolvedValue({ ids: [1, 2, 3], origins: { 1: 'deal', 2: 'both', 3: 'company' } });
        mocks.listByIds.mockResolvedValue([row(1), row(2), row(3)]);
        const store = createStore();

        await run(store, fetchCrmContacts());

        expect(mocks.loadSources).toHaveBeenCalledWith({ dealId: 5, companyId: 7 });
        const [ids, select] = mocks.listByIds.mock.calls[0] as [number[], string[]];
        expect(ids).toEqual([1, 2, 3]);
        expect(select).toContain('PHONE');
        expect(select).toContain('UF_CRM_ORK_LPR');

        const state = store.getState().crmContact;
        expect(state.status).toBe('ready');
        expect(state.items.map(item => [item.id, item.origin])).toEqual([
            [1, 'deal'],
            [2, 'both'],
            [3, 'company'],
        ]);
        expect(state.items[0]?.traits).toEqual({ ork_is_lpr: 'lpr' });
        expect(state.items[0]?.phones).toEqual([{ id: 'p1', value: '+79000000001', type: 'WORK' }]);
        expect(state.hidden).toBe(0);
    });

    it('контакт, привязанный, но не прочитанный (нет прав), считается скрытым', async () => {
        mocks.loadSources.mockResolvedValue({ ids: [1, 2], origins: { 1: 'deal', 2: 'deal' } });
        mocks.listByIds.mockResolvedValue([row(1)]);
        const store = createStore();

        await run(store, fetchCrmContacts());

        expect(store.getState().crmContact.items).toHaveLength(1);
        expect(store.getState().crmContact.hidden).toBe(1);
    });

    it('уже загруженное для той же пары не перечитывается, force читает заново', async () => {
        mocks.loadSources.mockResolvedValue({ ids: [1], origins: { 1: 'deal' } });
        mocks.listByIds.mockResolvedValue([row(1)]);
        const store = createStore();

        await run(store, fetchCrmContacts());
        await run(store, fetchCrmContacts());
        expect(mocks.loadSources).toHaveBeenCalledTimes(1);

        await run(store, fetchCrmContacts({ force: true }));
        expect(mocks.loadSources).toHaveBeenCalledTimes(2);
    });

    it('два экрана подряд делят один запрос', async () => {
        mocks.loadSources.mockResolvedValue({ ids: [1], origins: { 1: 'deal' } });
        mocks.listByIds.mockResolvedValue([row(1)]);
        const store = createStore();

        await Promise.all([run(store, fetchCrmContacts()), run(store, fetchCrmContacts())]);

        expect(mocks.loadSources).toHaveBeenCalledTimes(1);
    });

    it('слепка портала нет: признаков не знаем, не грузим', async () => {
        const store = createStore({ portal: false });
        await run(store, fetchCrmContacts());
        expect(mocks.loadSources).not.toHaveBeenCalled();
        expect(store.getState().crmContact.status).toBe('idle');
    });

    it('ни сделки, ни компании: пустой готовый список без запросов', async () => {
        const store = createStore({ dealId: null, companyId: null });
        await run(store, fetchCrmContacts());
        expect(mocks.loadSources).not.toHaveBeenCalled();
        expect(store.getState().crmContact.status).toBe('ready');
        expect(store.getState().crmContact.items).toEqual([]);
    });

    it('сбой загрузки: ошибка в состоянии, список не выдаётся за полный', async () => {
        mocks.loadSources.mockRejectedValue(new Error('нет ответа'));
        const store = createStore();

        await run(store, fetchCrmContacts());

        expect(store.getState().crmContact.status).toBe('error');
        expect(store.getState().crmContact.error).toBe('нет ответа');
        expect(store.getState().crmContact.items).toEqual([]);
    });
});

const seed = async (store: ReturnType<typeof createStore>) => {
    mocks.loadSources.mockResolvedValue({ ids: [1], origins: { 1: 'deal' } });
    mocks.listByIds.mockResolvedValue([row(1)]);
    await run(store, fetchCrmContacts());
    mocks.loadSources.mockClear();
    mocks.listByIds.mockClear();
};

describe('createCrmContact', () => {
    const traitFields = toTraitFields([lprField]);
    const filledDraft = () => ({
        ...blankContactDraft(traitFields),
        name: 'Пётр',
        lastName: 'Петров',
        phones: [{ id: null, value: '+7 900 111-22-33', type: 'MOBILE' }],
        traits: { ork_is_lpr: 'lpr' },
    });

    it('создаёт с компанией и ответственным, привязывает к сделке, показывает с пометкой «оба»', async () => {
        const store = createStore();
        await seed(store);
        mocks.create.mockResolvedValue(9);
        mocks.linkToDeal.mockResolvedValue(true);
        mocks.listByIds.mockResolvedValue([row(9)]);

        const ok = await run<boolean>(store, createCrmContact(filledDraft()));

        expect(ok).toBe(true);
        expect(mocks.create).toHaveBeenCalledWith({
            LAST_NAME: 'Петров',
            NAME: 'Пётр',
            PHONE: [{ VALUE: '+79001112233', VALUE_TYPE: 'MOBILE' }],
            UF_CRM_ORK_LPR: 103,
            COMPANY_ID: 7,
            ASSIGNED_BY_ID: 3,
        });
        expect(mocks.linkToDeal).toHaveBeenCalledWith(5, 9);
        const created = store.getState().crmContact.items.find(item => item.id === 9);
        expect(created?.origin).toBe('both');
        expect(store.getState().crmContact.creating).toBe(false);
    });

    it('контакт создан, привязка к сделке не удалась: окно закрывается, над списком сообщение, источник «компания»', async () => {
        const store = createStore();
        await seed(store);
        mocks.create.mockResolvedValue(9);
        mocks.linkToDeal.mockRejectedValue(new Error('нет прав'));
        mocks.listByIds.mockResolvedValue([row(9)]);

        const ok = await run<boolean>(store, createCrmContact(filledDraft()));

        expect(ok).toBe(true);
        expect(store.getState().crmContact.notice).toContain('не добавлен в сделку');
        expect(store.getState().crmContact.items.find(item => item.id === 9)?.origin).toBe('company');
    });

    it('без телефона не уходит на портал', async () => {
        const store = createStore();
        await seed(store);

        const ok = await run<boolean>(
            store,
            createCrmContact({ ...filledDraft(), phones: [{ id: null, value: '', type: 'WORK' }] }),
        );

        expect(ok).toBe(false);
        expect(mocks.create).not.toHaveBeenCalled();
        expect(store.getState().crmContact.formError).toBe('Напишите телефон контакта');
    });

    it('отказ портала при создании: ошибка в окне, привязки не было', async () => {
        const store = createStore();
        await seed(store);
        mocks.create.mockRejectedValue(new Error('отказ'));

        const ok = await run<boolean>(store, createCrmContact(filledDraft()));

        expect(ok).toBe(false);
        expect(mocks.linkToDeal).not.toHaveBeenCalled();
        expect(store.getState().crmContact.formError).toContain('Не сохранилось');
        expect(store.getState().crmContact.creating).toBe(false);
    });
});

describe('updateCrmContact', () => {
    it('в Битрикс уходит только изменённое с ID записей, затем контакт перечитывается', async () => {
        const store = createStore();
        await seed(store);
        mocks.update.mockResolvedValue(undefined);
        mocks.listByIds.mockResolvedValue([row(1, { POST: 'Владелец' })]);

        const ok = await run<boolean>(
            store,
            updateCrmContact(
                1,
                { post: 'Владелец', phones: [{ id: 'p1', value: '+7 900 555-66-77', type: 'WORK' }] },
                'cell',
            ),
        );

        expect(ok).toBe(true);
        expect(mocks.update).toHaveBeenCalledWith(1, {
            POST: 'Владелец',
            PHONE: [{ ID: 'p1', VALUE: '+79005556677', VALUE_TYPE: 'WORK' }],
        });
        expect(store.getState().crmContact.items[0]?.post).toBe('Владелец');
        expect(store.getState().crmContact.items[0]?.origin).toBe('deal');
        expect(store.getState().crmContact.savingIds).toEqual([]);
    });

    it('признак пишется id значения', async () => {
        const store = createStore();
        await seed(store);
        mocks.update.mockResolvedValue(undefined);
        mocks.listByIds.mockResolvedValue([row(1, { UF_CRM_ORK_LPR: '101' })]);

        await run(store, updateCrmContact(1, { traits: { ork_is_lpr: 'none' } }, 'cell'));

        expect(mocks.update).toHaveBeenCalledWith(1, { UF_CRM_ORK_LPR: 101 });
    });

    it('ничего не изменилось: запроса нет', async () => {
        const store = createStore();
        await seed(store);

        const ok = await run<boolean>(store, updateCrmContact(1, { post: 'Директор' }, 'cell'));

        expect(ok).toBe(true);
        expect(mocks.update).not.toHaveBeenCalled();
    });

    it('некорректный телефон из ячейки: на портал не уходит, над списком сообщение, поля сбрасываются', async () => {
        const store = createStore();
        await seed(store);

        const ok = await run<boolean>(
            store,
            updateCrmContact(1, { phones: [{ id: 'p1', value: 'не номер', type: 'WORK' }] }, 'cell'),
        );

        expect(ok).toBe(false);
        expect(mocks.update).not.toHaveBeenCalled();
        expect(store.getState().crmContact.notice).toBe('Некорректный телефон');
        expect(store.getState().crmContact.failedSaves).toEqual({ 1: 1 });
    });

    it('отказ портала: сообщение, поля сбрасываются, блокировка строки снята', async () => {
        const store = createStore();
        await seed(store);
        mocks.update.mockRejectedValue(new Error('отказ'));

        const ok = await run<boolean>(store, updateCrmContact(1, { post: 'Владелец' }, 'cell'));

        expect(ok).toBe(false);
        expect(store.getState().crmContact.notice).toContain('Не сохранилось');
        expect(store.getState().crmContact.failedSaves).toEqual({ 1: 1 });
        expect(store.getState().crmContact.savingIds).toEqual([]);
        // на экране остаётся то, что на портале
        expect(store.getState().crmContact.items[0]?.post).toBe('Директор');
    });

    it('отказ из окна правки идёт в ошибку формы, над списком сообщения нет', async () => {
        const store = createStore();
        await seed(store);
        mocks.update.mockRejectedValue(new Error('отказ'));

        await run(store, updateCrmContact(1, { post: 'Владелец' }, 'form'));

        expect(store.getState().crmContact.formError).toContain('Не сохранилось');
        expect(store.getState().crmContact.notice).toBeNull();
    });

    it('запись прошла, перечитать контакт не вышло: отказа сохранения нет, список перечитывается целиком', async () => {
        const store = createStore();
        await seed(store);
        mocks.update.mockResolvedValue(undefined);
        mocks.listByIds
            .mockRejectedValueOnce(new Error('сеть'))
            .mockResolvedValueOnce([row(1, { POST: 'Владелец' })]);
        mocks.loadSources.mockResolvedValue({ ids: [1], origins: { 1: 'deal' } });

        const ok = await run<boolean>(store, updateCrmContact(1, { post: 'Владелец' }, 'cell'));

        expect(ok).toBe(true);
        expect(store.getState().crmContact.notice).toBeNull();
        expect(store.getState().crmContact.items[0]?.post).toBe('Владелец');
    });

    it('чужого контакта в списке нет: ничего не делает', async () => {
        const store = createStore();
        await seed(store);
        await expect(run(store, updateCrmContact(404, { post: 'X' }, 'cell'))).resolves.toBe(false);
        expect(mocks.update).not.toHaveBeenCalled();
    });

    it('правки одного контакта идут по очереди: вторая читает контакт после первой записи', async () => {
        const store = createStore();
        await seed(store);
        let releaseFirst: () => void = () => undefined;
        mocks.update
            .mockImplementationOnce(
                () =>
                    new Promise<void>(resolve => {
                        releaseFirst = resolve;
                    }),
            )
            .mockResolvedValue(undefined);
        mocks.listByIds
            .mockResolvedValueOnce([row(1, { POST: 'Владелец' })])
            .mockResolvedValueOnce([row(1, { POST: 'Владелец', NAME: 'Пётр' })]);

        const first = run<boolean>(store, updateCrmContact(1, { post: 'Владелец' }, 'cell'));
        const second = run<boolean>(store, updateCrmContact(1, { name: 'Пётр' }, 'cell'));
        await new Promise(resolve => setTimeout(resolve, 0));

        // первая запись ещё идёт: вторая ждёт
        expect(mocks.update).toHaveBeenCalledTimes(1);

        releaseFirst();
        await expect(Promise.all([first, second])).resolves.toEqual([true, true]);

        expect(mocks.update).toHaveBeenCalledTimes(2);
        expect(mocks.update).toHaveBeenNthCalledWith(1, 1, { POST: 'Владелец' });
        expect(mocks.update).toHaveBeenNthCalledWith(2, 1, { NAME: 'Пётр' });
        expect(store.getState().crmContact.items[0]).toMatchObject({ post: 'Владелец', name: 'Пётр' });
        expect(store.getState().crmContact.savingIds).toEqual([]);
    });

    it('сбой одной правки не блокирует следующую того же контакта', async () => {
        const store = createStore();
        await seed(store);
        mocks.update.mockRejectedValueOnce(new Error('отказ')).mockResolvedValue(undefined);
        mocks.listByIds.mockResolvedValue([row(1, { POST: 'Владелец' })]);

        const first = await run<boolean>(store, updateCrmContact(1, { post: 'Первый' }, 'cell'));
        const second = await run<boolean>(store, updateCrmContact(1, { post: 'Владелец' }, 'cell'));

        expect(first).toBe(false);
        expect(second).toBe(true);
        expect(store.getState().crmContact.items[0]?.post).toBe('Владелец');
    });
});
