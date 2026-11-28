import type {
    ContactDraft,
    ContactDraftPatch,
    ContactTraitField,
    CrmContact,
} from '../model';
import {
    EMAIL_TYPE_OPTIONS,
    PHONE_TYPE_OPTIONS,
    blankMultiValue,
} from './multi-value.util';

/** Контакт → поля формы правки. */
export const contactToDraft = (contact: CrmContact): ContactDraft => ({
    lastName: contact.lastName,
    name: contact.name,
    secondName: contact.secondName,
    post: contact.post,
    comments: contact.comments,
    phones: contact.phones.map(item => ({ ...item })),
    emails: contact.emails.map(item => ({ ...item })),
    traits: { ...contact.traits },
});

/** Пустая форма создания: по одной пустой строке телефона и почты. */
export const blankContactDraft = (
    traitFields: readonly ContactTraitField[],
): ContactDraft => ({
    lastName: '',
    name: '',
    secondName: '',
    post: '',
    comments: '',
    phones: [blankMultiValue(PHONE_TYPE_OPTIONS[0]?.value)],
    emails: [blankMultiValue(EMAIL_TYPE_OPTIONS[0]?.value)],
    traits: Object.fromEntries(traitFields.map(field => [field.code, ''])),
});

/** Контакт с применённым патчем: то, что получится после сохранения. */
export const applyDraftPatch = (
    contact: CrmContact,
    patch: ContactDraftPatch,
): ContactDraft => ({
    ...contactToDraft(contact),
    ...patch,
    traits: { ...contact.traits, ...(patch.traits ?? {}) },
});
