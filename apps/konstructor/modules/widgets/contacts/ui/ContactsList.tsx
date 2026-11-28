'use client';

import {
    ContactCardsGrid,
    ContactsTable,
} from '@workspace/crm-contacts/ui';
import type {
    ContactDraftPatch,
    ContactsLayout,
    ContactTraitField,
    CrmContact,
} from '@workspace/crm-contacts';

export interface ContactsListProps {
    layout: ContactsLayout;
    contacts: CrmContact[];
    traitFields: ContactTraitField[];
    busyIds: number[];
    resetTokens: Record<number, number>;
    onPatch: (contactId: number, patch: ContactDraftPatch) => void;
    onEdit: (contact: CrmContact) => void;
}

/** Список контактов: до пяти карточками, больше таблицей с правкой на месте. */
export const ContactsList = ({
    layout,
    contacts,
    traitFields,
    busyIds,
    resetTokens,
    onPatch,
    onEdit,
}: ContactsListProps) =>
    layout === 'table' ? (
        <ContactsTable
            contacts={contacts}
            traitFields={traitFields}
            busyIds={busyIds}
            resetTokens={resetTokens}
            onPatch={onPatch}
            onEdit={onEdit}
        />
    ) : (
        <ContactCardsGrid
            contacts={contacts}
            traitFields={traitFields}
            onEdit={onEdit}
            emptyText="Контактов пока нет: добавьте первый кнопкой «Новый контакт»"
        />
    );
