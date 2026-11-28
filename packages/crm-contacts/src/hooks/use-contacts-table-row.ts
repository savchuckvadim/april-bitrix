'use client';

import type { ContactDraftPatch, CrmContact } from '../model';
import { withPrimaryValue } from '../lib/multi-value.util';

export interface UseContactsTableRowParams {
    contact: CrmContact;
    onPatch: (contactId: number, patch: ContactDraftPatch) => void;
}

/**
 * Правка ячеек строки: каждая ячейка превращается в патч одного поля. Телефон и
 * почта в ячейке это первая запись, остальные записи остаются как были.
 */
export const useContactsTableRow = ({ contact, onPatch }: UseContactsTableRowParams) => ({
    setLastName: (value: string) => onPatch(contact.id, { lastName: value }),
    setName: (value: string) => onPatch(contact.id, { name: value }),
    setPost: (value: string) => onPatch(contact.id, { post: value }),
    setPhone: (value: string) =>
        onPatch(contact.id, { phones: withPrimaryValue(contact.phones, value) }),
    setEmail: (value: string) =>
        onPatch(contact.id, { emails: withPrimaryValue(contact.emails, value) }),
    setTrait: (code: string, optionCode: string) =>
        onPatch(contact.id, { traits: { [code]: optionCode } }),
});
