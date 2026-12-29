import { PayloadAction, createSlice } from "@reduxjs/toolkit";
import { EV_CONTACT_PROP, EV_CONTACT_TYPE } from "../type/event-contact-type";
import { ContactEventType, SetCreatingContactProp, SetCreatingContact, SetCurrentEventContact, SetFetchedEventContact } from "../type/state-contact-type";
import { PBXContactStateItem } from "../type/pbx-contact-type";

//TYPES
export type EventContactState = typeof initialState



const getEmptyContact = () => ({
    [EV_CONTACT_PROP.NAME]: '',
    [EV_CONTACT_PROP.PHONE]: '',
    [EV_CONTACT_PROP.EMAIL]: '',
    [EV_CONTACT_PROP.POST]: '',
} as { [key in EV_CONTACT_PROP]: string })

const initialState = {

    contacts: [] as PBXContactStateItem[],
    current: {
        plan: null as null | undefined | PBXContactStateItem,
        report: null as null | undefined | PBXContactStateItem,
        // default: null as null | EVContact,
        // type: null as 'new' | 'updating' | 'existing' | null
    },
    creating: {
        type: null as null | ContactEventType,
        contact: getEmptyContact(),
        /** Почему контакт не сохранился; пустая строка — ошибки нет. */
        error: '',
        isFetched: false,


    },
    isFetched: false as boolean,
    isLoading: false as boolean,
    isCreating: false as boolean,
    // errors: {
    //     fetching: [] as string[],
    // }
}


const eventContactSlice = createSlice({
    name: 'eventContactSlice',
    initialState,
    reducers: {

        setFetchedContacts: (
            state: EventContactState,
            action: PayloadAction<SetFetchedEventContact>

        ) => {

            const pay = action.payload
            state.contacts = pay.contacts
            state.isFetched = true
            state.isLoading = false

        },
        setCurrentContact: (
            state: EventContactState,
            action: PayloadAction<SetCurrentEventContact>

        ) => {

            const pay = action.payload
            const currentContact = state.contacts.find((contact) => contact.ID == pay.contactId)

            if (pay.type == 'plan') {
                state.current.plan = currentContact

            } else if (pay.type == 'report') {
                state.current.report = currentContact

            }
        },

        setInitCurrentContact: (
            state: EventContactState,
            action: PayloadAction<SetCurrentEventContact>

        ) => {

            const pay = action.payload
            if (pay.contactId) {
                const currentContact = state.contacts.find((contact) => contact.ID == pay.contactId)
                state.current.report = currentContact
                state.current.plan = currentContact

            } else {
                state.current.report = null
                state.current.plan = null

            }


        },


        setCreatingContact: (
            state: EventContactState,
            action: PayloadAction<SetCreatingContact>

        ) => {
            const isCreating = action.payload.isCreating
            state.isCreating = isCreating
            state.creating.type = isCreating ? action.payload.type : null
            state.creating.contact = getEmptyContact()
            state.creating.error = ''
        },
        setCreatingError: (
            state: EventContactState,
            action: PayloadAction<string>
        ) => {
            state.creating.error = action.payload
        },
        setContactProp: (
            state: EventContactState,
            action: PayloadAction<SetCreatingContactProp>

        ) => {
            const prop = action.payload.type as EV_CONTACT_PROP
            if (prop) {
                if (prop != 'ID') {
                    state.creating.contact[prop] = action.payload.value

                }
            }
        },
        setCreatingFetching: (
            state: EventContactState,
            action: PayloadAction<{ status: boolean }>
        ) => {
            state.creating.isFetched = action.payload.status
            if (action.payload.status) state.creating.error = ''
        },
        setCreatedContact: (
            state: EventContactState,
            action: PayloadAction<{ type: EV_CONTACT_TYPE, contact: PBXContactStateItem }>
        ) => {
            const crtdContact = action.payload.contact
            const crtdContactType = action.payload.type

            const isHave = state.contacts.find(contact => contact.ID == crtdContact.ID)
            if (!isHave) state.contacts.push(crtdContact)

            state.current[crtdContactType] = crtdContact
        },

        /** Один контакт стоит и в списке, и в отчёте, и в плане: меняется везде. */
        setUpdatedContact: (
            state: EventContactState,
            action: PayloadAction<PBXContactStateItem>
        ) => {
            const updated = action.payload
            const refresh = (contact: PBXContactStateItem) =>
                contact?.ID == updated.ID ? updated : contact

            state.contacts = state.contacts.map(refresh)
            state.current.plan = refresh(state.current.plan)
            state.current.report = refresh(state.current.report)
        },
    },

});


//utils


export const eventContactReducer = eventContactSlice.reducer;

// Экспорт actions
export const eventContactActions = eventContactSlice.actions;