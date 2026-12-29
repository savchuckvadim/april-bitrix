import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { EV_CONTACT_PROP, EV_CONTACT_TYPE } from '../type/event-contact-type';
import type { PBXContactStateItem } from '../type/pbx-contact-type';
import type {
    ContactsStatus,
    NewContactFields,
    NewContactProp,
} from '../type/state-contact-type';

interface NewContactState {
    /** Куда встанет новый контакт; null — окно закрыто. */
    type: EV_CONTACT_TYPE | null;
    contact: NewContactFields;
    isSaving: boolean;
    /** Почему контакт не сохранился; пустая строка — ошибки нет. */
    error: string;
}

export interface EventContactState {
    /** Контакты компании. */
    contacts: PBXContactStateItem[];
    status: ContactsStatus;
    current: Record<EV_CONTACT_TYPE, PBXContactStateItem | null>;
    /** Контакт задачи, открытой раньше, чем пришёл список контактов. */
    awaitedId: number | null;
    creating: NewContactState;
}

const CLOSED_WINDOW: NewContactState = {
    type: null,
    contact: {
        [EV_CONTACT_PROP.NAME]: '',
        [EV_CONTACT_PROP.PHONE]: '',
        [EV_CONTACT_PROP.EMAIL]: '',
        [EV_CONTACT_PROP.POST]: '',
    },
    isSaving: false,
    error: '',
};

const initialState: EventContactState = {
    contacts: [],
    status: 'loading',
    current: {
        [EV_CONTACT_TYPE.REPORT]: null,
        [EV_CONTACT_TYPE.PLAN]: null,
    },
    awaitedId: null,
    creating: CLOSED_WINDOW,
};

const findContact = (
    { contacts }: EventContactState,
    contactId: number | null,
): PBXContactStateItem | null =>
    // Битрикс отдаёт номера то строкой, то числом.
    contacts.find(({ ID }) => Number(ID) === Number(contactId)) ?? null;

const eventContactSlice = createSlice({
    name: 'eventContactSlice',
    initialState,
    reducers: {
        setContactsLoading: (state: EventContactState) => {
            state.status = 'loading';
        },

        setContactsFailed: (state: EventContactState) => {
            state.status = 'failed';
            state.awaitedId = null;
        },

        setFetchedContacts: (
            state: EventContactState,
            action: PayloadAction<{ contacts: PBXContactStateItem[] }>,
        ) => {
            state.contacts = action.payload.contacts;
            state.status = 'ready';

            const awaited = state.awaitedId
                ? findContact(state, state.awaitedId)
                : null;
            state.awaitedId = null;
            if (!awaited) return;
            state.current[EV_CONTACT_TYPE.REPORT] = awaited;
            state.current[EV_CONTACT_TYPE.PLAN] = awaited;
        },

        /** Контакт открытой задачи: сразу и в отчёт, и в план. */
        setTaskContact: (
            state: EventContactState,
            action: PayloadAction<number | null>,
        ) => {
            const contact = findContact(state, action.payload);
            state.current[EV_CONTACT_TYPE.REPORT] = contact;
            state.current[EV_CONTACT_TYPE.PLAN] = contact;
            state.awaitedId =
                !contact && state.status === 'loading' ? action.payload : null;
        },

        /** Контакт выбрали или убрали сами. */
        setCurrentContact: (
            state: EventContactState,
            action: PayloadAction<{
                type: EV_CONTACT_TYPE;
                contactId: number | null;
            }>,
        ) => {
            const { type, contactId } = action.payload;
            state.current[type] = findContact(state, contactId);
            state.awaitedId = null;
        },

        openNewContact: (
            state: EventContactState,
            action: PayloadAction<EV_CONTACT_TYPE>,
        ) => {
            state.creating = { ...CLOSED_WINDOW, type: action.payload };
        },

        closeNewContact: (state: EventContactState) => {
            state.creating = CLOSED_WINDOW;
        },

        setNewContactProp: (
            state: EventContactState,
            action: PayloadAction<{ prop: NewContactProp; value: string }>,
        ) => {
            state.creating.contact[action.payload.prop] = action.payload.value;
        },

        startSaving: (state: EventContactState) => {
            state.creating.isSaving = true;
            state.creating.error = '';
        },

        failSaving: (
            state: EventContactState,
            action: PayloadAction<string>,
        ) => {
            state.creating.isSaving = false;
            state.creating.error = action.payload;
        },

        /** Новый контакт сохранён: он в списке и выбран, окно закрывается. */
        setCreatedContact: (
            state: EventContactState,
            action: PayloadAction<{
                type: EV_CONTACT_TYPE;
                contact: PBXContactStateItem;
            }>,
        ) => {
            const { type, contact } = action.payload;
            if (!findContact(state, contact.ID)) state.contacts.push(contact);
            state.current[type] = contact;
            state.awaitedId = null;
            state.creating = CLOSED_WINDOW;
        },

        /** Один контакт стоит и в списке, и в отчёте, и в плане: меняется везде. */
        setUpdatedContact: (
            state: EventContactState,
            action: PayloadAction<PBXContactStateItem>,
        ) => {
            const updated = action.payload;
            const refresh = (contact: PBXContactStateItem | null) =>
                Number(contact?.ID) === Number(updated.ID) ? updated : contact;

            state.contacts = state.contacts.map(refresh);
            Object.values(EV_CONTACT_TYPE).forEach(type => {
                state.current[type] = refresh(state.current[type]);
            });
        },
    },
});

export const eventContactReducer = eventContactSlice.reducer;
export const eventContactActions = eventContactSlice.actions;
