import type { AppDispatch, AppGetState } from "@/modules/app/model/store";
import { eventContactActions, } from "./EventContactSlice";
import { EV_CONTACT_PROP, EV_CONTACT_TYPE } from "../type/event-contact-type";
import { eventActions, getEmptyErrors, hasErrors } from "@/modules/processes/event/model/EventSlice";
import { chunkArray, validateInput } from "../util/contact-util";
import { DUSER_ROLE } from "@/modules/features/Departament/type/department-type";
import { Bitrix } from '@workspace/bitrix';
import { BXContact, BXTask } from "@workspace/bx";
import { Portal } from "@workspace/pbx";

import { getContactsRequestSelect, getPbxContactByContact, getPBXContactsSetupData } from "../util/pbx-contact-util";
import { PBXContactFieldData, PBXContactStateItem } from "../type/pbx-contact-type";
// BXEntityContact (legacy bx type) -> use `any` for the raw crm.company.contact.items.get row.

export const getCompanyContacts = (
    portal: Portal,
    // companyId: number
) => async (
    dispatch: AppDispatch, getState: AppGetState
) => {
        const state = getState()
        const company = state.app.bitrix.company
        const companyId = company.ID

        const contactsFrom = await Bitrix.getService().api.call(
            'crm.company.contact.items.get',
            {
                id: companyId
            },
        );

        const contactIds = contactsFrom && contactsFrom?.map((contact: any) => contact.CONTACT_ID) || []
        let contacts = [] as BXContact[]

        const select = getContactsRequestSelect()
        if (contactIds && contactIds.length) {
            const chunks = chunkArray<number>(contactIds, 50);
            const allContacts = [];
            for (const chunk of chunks) {
                const result = await Bitrix.getService().api.call(
                    'crm.contact.list',
                    {
                        filter: {
                            'ID': chunk
                        },
                        select
                    },
                ) as BXContact[];
                
                result &&  allContacts.push(...result);
            }
            contacts = allContacts;
        }

        
        if (contacts && contacts.length) {
            dispatch(
                setInitPBXContact(portal, contacts)
            )
        }

    }

export const setCurrentReportContact = (
    currentTask: BXTask | null
) => async (
    dispatch: AppDispatch, getState: AppGetState
) => {
        if (currentTask) {


            if (currentTask.ufCrmTask) {
                const taskContactcrmString = currentTask.ufCrmTask.find(crm => crm.startsWith('C') && !crm.startsWith('CO'));

                if (taskContactcrmString) {
                    const idString = taskContactcrmString.split('_')[1]; // '678'
                    const contactId = Number(idString)
                    if (contactId) {
                        dispatch(
                            eventContactActions
                                .setInitCurrentContact(
                                    {
                                        type: 'init',
                                        contactId
                                    }
                                )
                        )
                    }
                }
            }

        } else {
            dispatch(
                eventContactActions
                    .setInitCurrentContact(
                        {
                            type: 'init',
                            contactId: null
                        }
                    )
            )
        }
    }






export const saveCreatedContact = (
    // contact: EVContact,
    type: EV_CONTACT_TYPE
) => async (
    dispatch: AppDispatch, getState: AppGetState
) => {
        dispatch(
            eventContactActions
                .setCreatingFetching({ status: true })
        )

        const state = getState()
        const portal = state.portal.portal
        const contactState = state.contact.creating
        const creatingContact = contactState.contact
        const name = creatingContact.NAME
        const email = creatingContact.EMAIL
        const phone = creatingContact.PHONE


        const errors = getEmptyErrors()


        errors.NAME = name ? '' : 'Напишите имя контакта'
        errors.EMAIL = email
            ? validateInput(email, EV_CONTACT_PROP.EMAIL)
            : 'Напишите email контакта'
        errors.PHONE = phone
            ? validateInput(phone, EV_CONTACT_PROP.PHONE)
            : 'Напишите телефон контакта'

        if (hasErrors(errors)) {
            dispatch(eventActions.setErrors(errors))
        } else {
            const currentCompanyId = state.app.bitrix.company.ID

            const currentUserId = state.department[DUSER_ROLE.RESPONSIBLE].ID

            const fields = {
                ...creatingContact,
                "PHONE": [{ "VALUE": creatingContact.PHONE }],
                "EMAIL": [{ "VALUE": creatingContact.EMAIL }],
                "ASSIGNED_BY_ID": currentUserId,
                'COMPANY_ID': currentCompanyId

            }
            const data = { fields }

            const contactId = await Bitrix.getService().api.call(
                'crm.contact.add',
                data,
            )
            const contact = await Bitrix.getService().api.call(
                'crm.contact.get',
                { ID: contactId },
            )
            const pbxContact = getPbxContactByContact(portal, contact)
            if (contactId && pbxContact) {


                dispatch(eventContactActions
                    .setCreatedContact(
                        {
                            contact: pbxContact,
                            type
                        }
                    ))
            }

            dispatch(
                eventContactActions
                    .setCreatingContact({
                        isCreating: false, type: null
                    })
            )

        }


        dispatch(
            eventContactActions
                .setCreatingFetching({ status: false })
        )
    }




export const setInitPBXContact =
    (portal: Portal, contacts: BXContact[]) =>
        async (dispatch: AppDispatch, getState: AppGetState) => {

            const allContacts = [] as PBXContactStateItem[];

            contacts.forEach((contact: BXContact) => {

                const resultContact = getPbxContactByContact(portal, contact)
                allContacts.push(resultContact);
            });

            dispatch(
                eventContactActions
                    .setFetchedContacts({
                        contacts: allContacts
                    })
            )

        };

export const setUpdatingContactStatus = (type: EV_CONTACT_TYPE, status: boolean) => async (dispatch: AppDispatch, getState: AppGetState) => {

    const contactId = getState().contact.current[type]?.ID
    dispatch(
        eventContactActions.setUpdatingContactStatus({
            contactId,
            status
        })

    )



}
