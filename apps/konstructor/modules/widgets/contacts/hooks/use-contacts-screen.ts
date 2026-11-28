'use client';

import { useState } from 'react';
import {
    blankContactDraft,
    contactToDraft,
    pickContactsLayout,
    type ContactDraft,
    type ContactDraftPatch,
    type CrmContact,
} from '@workspace/crm-contacts';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    contactsCountText,
    contactsGapParts,
    contactsSourceParts,
    createCrmContact,
    crmContactActions,
    hiddenContactsText,
    updateCrmContact,
    useCrmContacts,
} from '@/modules/entities/crm-contact';
import { useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { dialogContactId, type ContactsDialog } from '../lib/contacts-dialog.util';

/**
 * Страница «Контакты»: контакты сделки и компании карточками или таблицей,
 * окна создания и правки. Данные и сохранение в слайсе `crm-contact`, здесь
 * только то, что нужно экрану.
 */
export const useContactsScreen = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const crm = useCrmContacts();
    const saving = useAppSelector(state => state.crmContact);
    const [dialog, setDialog] = useState<ContactsDialog>(null);

    const editedId = dialogContactId(dialog);

    const open = (next: ContactsDialog) => {
        dispatch(crmContactActions.setFormError(null));
        setDialog(next);
    };

    const closeDialog = () => {
        setDialog(null);
        dispatch(crmContactActions.setFormError(null));
    };

    return {
        back: nav.back,
        isLoading: crm.isLoading,
        isFailed: crm.isFailed,
        error: crm.error,
        hasScope: crm.hasScope,
        reload: crm.reload,
        contacts: crm.contacts,
        traitFields: crm.traitFields,
        layout: pickContactsLayout(crm.contacts.length),
        countText: contactsCountText(crm.fill.total),
        sourceParts: contactsSourceParts(crm.fill),
        gapParts: contactsGapParts(crm.fill),
        hiddenText: hiddenContactsText(crm.hidden),
        notice: saving.notice,
        dismissNotice: () => dispatch(crmContactActions.setNotice(null)),
        busyIds: saving.savingIds,
        resetTokens: saving.failedSaves,
        dialog,
        isSaving: saving.creating || (editedId !== null && saving.savingIds.includes(editedId)),
        formError: saving.formError,
        openCreate: () => open({ mode: 'create', draft: blankContactDraft(crm.traitFields) }),
        openEdit: (contact: CrmContact) =>
            open({ mode: 'edit', contactId: contact.id, draft: contactToDraft(contact) }),
        closeDialog,
        /** Правка одной ячейки таблицы. */
        patchContact: (contactId: number, patch: ContactDraftPatch) =>
            void dispatch(updateCrmContact(contactId, patch, 'cell')),
        /**
         * Отправка окна: создание или правка. Черновик целиком годится патчем,
         * в портал уйдёт только отличающееся от контакта. Удачное сохранение
         * закрывает окно.
         */
        submitDialog: async (draft: ContactDraft) => {
            const saved =
                editedId === null
                    ? await dispatch(createCrmContact(draft))
                    : await dispatch(updateCrmContact(editedId, draft, 'form'));
            if (saved) closeDialog();
        },
    };
};
