export { crmContactActions, crmContactReducer, type CrmContactState } from './model/CrmContactSlice';
export { createCrmContact, fetchCrmContacts, updateCrmContact } from './model/CrmContactThunk';
export type { CrmContactSaveTarget } from './model/CrmContactThunk';
export {
    selectCrmContactScope,
    selectCrmContacts,
    selectCrmContactsFill,
    selectCrmContactsLoadState,
    selectCrmTraitFields,
} from './model/selectors';
export { crmContactsLoadState, type CrmContactsLoadState } from './lib/crm-contacts-load-state.util';
export { useCrmContacts } from './hooks/use-crm-contacts';
export {
    contactsCountText,
    contactsGapParts,
    contactsSourceParts,
    hiddenContactsText,
} from './lib/contacts-fill-view.util';
