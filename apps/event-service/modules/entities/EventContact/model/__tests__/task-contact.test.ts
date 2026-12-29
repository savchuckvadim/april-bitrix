import { describe, expect, it } from 'vitest';
import type { BXTask } from '@workspace/bx';
import { setupStore } from '@/modules/app/model/store';
import type { PBXContactStateItem } from '../../type/pbx-contact-type';
import { EV_CONTACT_TYPE } from '../../type/event-contact-type';
import { eventContactActions } from '../EventContactSlice';
import { setCurrentReportContact } from '../EventContactThunk';

const CONTACT = {
    ID: 15,
    NAME: 'Анна',
    fields: [],
} as unknown as PBXContactStateItem;
const task = (ufCrmTask: string[]) =>
    ({ id: 1, ufCrmTask }) as unknown as BXTask;

const openTask = (current: BXTask | null) => {
    const store = setupStore();
    store.dispatch(
        eventContactActions.setFetchedContacts({ contacts: [CONTACT] }),
    );
    store.dispatch(setCurrentReportContact(task(['CO_77', 'C_15'])));
    store.dispatch(setCurrentReportContact(current));
    return store.getState().contact.current;
};

describe('контакт открытой задачи', () => {
    it('встаёт и в отчёт, и в план', () => {
        const { report, plan } = openTask(task(['CO_77', 'C_15']));
        expect(report).toEqual(CONTACT);
        expect(plan).toEqual(CONTACT);
    });

    it.each([
        ['в задаче контакта нет', task(['CO_77'])],
        ['форма новая, без задачи', null],
    ])('%s — от прошлой задачи он не остаётся', (_name, current) => {
        const { report, plan } = openTask(current);
        expect(report).toBeNull();
        expect(plan).toBeNull();
    });
});

describe('задачу открыли раньше, чем пришли контакты', () => {
    const contactsArrived = eventContactActions.setFetchedContacts({
        contacts: [CONTACT],
    });
    const openEarly = () => {
        const store = setupStore();
        store.dispatch(setCurrentReportContact(task(['CO_77', 'C_15'])));
        return store;
    };

    it('контакт задачи встаёт, как только пришёл список', () => {
        const store = openEarly();
        expect(store.getState().contact.current.report).toBeNull();

        store.dispatch(contactsArrived);
        expect(store.getState().contact.current).toEqual({
            report: CONTACT,
            plan: CONTACT,
        });
    });

    it('убранный вручную со вторым списком не возвращается', () => {
        const store = openEarly();
        store.dispatch(contactsArrived);
        store.dispatch(
            eventContactActions.setCurrentContact({
                type: EV_CONTACT_TYPE.REPORT,
                contactId: null,
            }),
        );

        store.dispatch(contactsArrived);
        expect(store.getState().contact.current).toEqual({
            report: null,
            plan: CONTACT,
        });
    });
});
