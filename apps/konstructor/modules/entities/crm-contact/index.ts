export { crmContactActions, crmContactReducer, type CrmContactState } from './model/CrmContactSlice';
export { createCrmContact, fetchCrmContacts, updateCrmContact } from './model/CrmContactThunk';
export type { CrmContactSaveTarget } from './model/CrmContactThunk';
export {
    selectCrmContactScope,
    selectCrmContacts,
    selectCrmContactsFill,
    selectCrmTraitFields,
} from './model/selectors';
export { useCrmContacts } from './hooks/use-crm-contacts';
export {
    contactsCountText,
    contactsGapParts,
    contactsSourceParts,
    hiddenContactsText,
} from './lib/contacts-fill-view.util';
