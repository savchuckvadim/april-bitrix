import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { Bitrix } from '@workspace/bitrix';
import type { BXContact, BXTask } from '@workspace/bx';
import type { Portal } from '@workspace/pbx';
import { DUSER_ROLE } from '@/modules/features/Departament/type/department-type';
import {
    getEmptyErrors,
    hasErrors,
} from '@/modules/processes/event/lib/event-errors';
import { eventActions } from '@/modules/processes/event/model/EventSlice';
import { EV_CONTACT_PROP, EV_CONTACT_TYPE } from '../type/event-contact-type';
import { chunkArray, validateInput } from '../util/contact-util';
import {
    getContactsRequestSelect,
    getPbxContactByContact,
} from '../util/pbx-contact-util';
import { eventContactActions } from './EventContactSlice';

type ContactFields = Parameters<
    ReturnType<typeof Bitrix.getService>['contact']['set']
>[0];

/** Столько строк отдаёт одна страница списка контактов. */
const CONTACTS_PAGE_SIZE = 50;

export const getCompanyContacts =
    (portal: Portal) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const bitrix = Bitrix.getService();
        const links = await bitrix.company.contactItemsGet(
            getState().app.bitrix.company.ID,
        );
        const ids = links.map(link => Number(link.CONTACT_ID));

        const contacts: BXContact[] = [];
        for (const chunk of chunkArray(ids, CONTACTS_PAGE_SIZE)) {
            const page = await bitrix.contact.getList(
                { ID: chunk },
                getContactsRequestSelect(),
            );
            contacts.push(...((page?.result ?? []) as unknown as BXContact[]));
        }
        if (!contacts.length) return;

        dispatch(
            eventContactActions.setFetchedContacts({
                contacts: contacts.map(contact =>
                    getPbxContactByContact(portal, contact),
                ),
            }),
        );
    };

/** Привязка контакта в задаче: `C_678`; `CO_…` — это компания. */
const getTaskContactId = (task: BXTask): number | null => {
    const link = task.ufCrmTask?.find(
        crm => crm.startsWith('C') && !crm.startsWith('CO'),
    );
    return Number(link?.split('_')[1]) || null;
};

/**
 * Контакт задачи — сразу и в отчёт, и в план. Нет задачи или контакта в ней —
 * оба пустые: иначе остался бы контакт задачи, открытой до этой.
 */
export const setCurrentReportContact =
    (currentTask: BXTask | null) => (dispatch: AppDispatch) => {
        dispatch(
            eventContactActions.setInitCurrentContact({
                type: 'init',
                contactId: currentTask && getTaskContactId(currentTask),
            }),
        );
    };

const validateNewContact = (contact: Record<EV_CONTACT_PROP, string>) => {
    const errors = getEmptyErrors();
    errors.NAME = contact.NAME ? '' : 'Напишите имя контакта';
    errors.EMAIL = contact.EMAIL
        ? validateInput(contact.EMAIL, EV_CONTACT_PROP.EMAIL)
        : 'Напишите email контакта';
    errors.PHONE = contact.PHONE
        ? validateInput(contact.PHONE, EV_CONTACT_PROP.PHONE)
        : 'Напишите телефон контакта';
    return errors;
};

const createContact =
    () => async (_dispatch: AppDispatch, getState: AppGetState) => {
        const { app, contact, department, portal } = getState();
        const { contact: created } = contact.creating;
        const bitrix = Bitrix.getService();

        const fields = {
            ...created,
            PHONE: [{ VALUE: created.PHONE }],
            EMAIL: [{ VALUE: created.EMAIL }],
            ASSIGNED_BY_ID: department[DUSER_ROLE.RESPONSIBLE].ID,
            COMPANY_ID: app.bitrix.company.ID,
        };
        const contactId = (
            await bitrix.contact.set(fields as unknown as ContactFields)
        )?.result;
        const saved = (await bitrix.contact.get(Number(contactId)))
            ?.result as unknown as BXContact;
        if (!saved) throw new Error('Портал не вернул новый контакт');

        return getPbxContactByContact(portal.portal, saved);
    };

export const saveCreatedContact =
    (type: EV_CONTACT_TYPE) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const errors = validateNewContact(getState().contact.creating.contact);
        if (hasErrors(errors)) {
            dispatch(eventActions.setErrors(errors));
            return;
        }

        dispatch(eventContactActions.setCreatingFetching({ status: true }));
        try {
            const contact = await dispatch(createContact());
            dispatch(eventContactActions.setCreatedContact({ contact, type }));
            dispatch(
                eventContactActions.setCreatingContact({
                    isCreating: false,
                    type: null,
                }),
            );
        } catch (error) {
            console.error(
                'Контакт не сохранён',
                error instanceof Error ? error.message : '',
            );
            dispatch(
                eventContactActions.setCreatingError(
                    'Контакт не сохранён. Проверьте связь и нажмите «сохранить» ещё раз.',
                ),
            );
        } finally {
            dispatch(
                eventContactActions.setCreatingFetching({ status: false }),
            );
        }
    };

export const setUpdatingContactStatus =
    (type: EV_CONTACT_TYPE, status: boolean) =>
    (dispatch: AppDispatch, getState: AppGetState) => {
        dispatch(
            eventContactActions.setUpdatingContactStatus({
                contactId: getState().contact.current[type]?.ID,
                status,
            }),
        );
    };
