import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { Bitrix } from '@workspace/bitrix';
import type { BXTask } from '@workspace/bx';
import type { ServicePortal } from '@/modules/entities/April/Portal/type/service-portal';
import { DUSER_ROLE } from '@/modules/features/Departament/type/department-type';
import {
    getEmptyErrors,
    hasErrors,
} from '@/modules/processes/event/lib/event-errors';
import { eventActions } from '@/modules/processes/event/model/EventSlice';
import { EV_CONTACT_PROP, EV_CONTACT_TYPE } from '../type/event-contact-type';
import type { BitrixContact } from '../type/pbx-contact-type';
import type { NewContactFields } from '../type/state-contact-type';
import {
    chunkArray,
    normalizePhone,
    validateInput,
} from '../util/contact-util';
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

const NOT_CREATED =
    'Контакт не сохранён. Проверьте связь и нажмите «Сохранить» ещё раз.';

const fetchCompanyContacts = async (
    companyId: number,
): Promise<BitrixContact[]> => {
    const bitrix = Bitrix.getService();
    const links = await bitrix.company.contactItemsGet(companyId);
    const ids = links.map(link => Number(link.CONTACT_ID));

    const contacts: BitrixContact[] = [];
    for (const chunk of chunkArray(ids, CONTACTS_PAGE_SIZE)) {
        const page = await bitrix.contact.getList(
            { ID: chunk },
            getContactsRequestSelect(),
        );
        contacts.push(...((page?.result ?? []) as BitrixContact[]));
    }
    return contacts;
};

export const getCompanyContacts =
    (portal: ServicePortal) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        dispatch(eventContactActions.setContactsLoading());
        try {
            const contacts = await fetchCompanyContacts(
                getState().app.bitrix.company.ID,
            );
            dispatch(
                eventContactActions.setFetchedContacts({
                    contacts: contacts.map(contact =>
                        getPbxContactByContact(portal, contact),
                    ),
                }),
            );
        } catch (error) {
            console.error('Контакты компании не загрузились', error);
            dispatch(eventContactActions.setContactsFailed());
        }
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
            eventContactActions.setTaskContact(
                currentTask && getTaskContactId(currentTask),
            ),
        );
    };

const validateNewContact = (contact: NewContactFields) => {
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

/** Контакт целиком, каким его сейчас знает портал. */
export const readContact =
    (contactId: number) =>
    async (_dispatch: AppDispatch, getState: AppGetState) => {
        const saved = (await Bitrix.getService().contact.get(contactId))
            ?.result as BitrixContact;
        if (!saved) throw new Error('Портал не вернул контакт');

        return getPbxContactByContact(getState().portal.portal, saved);
    };

const createContact =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const { app, contact, department, portal } = getState();
        const { contact: created } = contact.creating;

        const fields = {
            ...created,
            PHONE: [{ VALUE: normalizePhone(created.PHONE) }],
            EMAIL: [{ VALUE: created.EMAIL.trim() }],
            ASSIGNED_BY_ID: department[DUSER_ROLE.RESPONSIBLE].ID,
            COMPANY_ID: app.bitrix.company.ID,
        };
        const response = await Bitrix.getService().contact.set(
            fields as unknown as ContactFields,
        );
        const contactId = Number(response?.result);
        if (!contactId) throw new Error('Портал не принял контакт');

        // Контакт уже создан. Не перечитали — берём введённое: просьба
        // сохранить ещё раз завела бы на портале двойника.
        return dispatch(readContact(contactId)).catch(() =>
            getPbxContactByContact(portal.portal, {
                ...created,
                ID: contactId,
                PHONE: fields.PHONE,
                EMAIL: fields.EMAIL,
            }),
        );
    };

export const saveCreatedContact =
    (type: EV_CONTACT_TYPE) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const errors = validateNewContact(getState().contact.creating.contact);
        if (hasErrors(errors)) {
            dispatch(eventActions.setErrors(errors));
            return;
        }

        dispatch(eventContactActions.startSaving());
        try {
            const contact = await dispatch(createContact());
            dispatch(eventContactActions.setCreatedContact({ contact, type }));
        } catch (error) {
            console.error(
                'Контакт не сохранён',
                error instanceof Error ? error.message : '',
            );
            dispatch(eventContactActions.failSaving(NOT_CREATED));
        }
    };
