import type { ContactDraft } from '@workspace/crm-contacts';

/**
 * Какое окно открыто на странице «Контакты»: создание, правка контакта или
 * никакого. Черновик собирается один раз при открытии: правка в списке под
 * окном не должна менять то, что человек уже набрал.
 */
export type ContactsDialog =
    | { mode: 'create'; draft: ContactDraft }
    | { mode: 'edit'; contactId: number; draft: ContactDraft }
    | null;

export const dialogTitle = (dialog: ContactsDialog): string =>
    dialog?.mode === 'edit' ? 'Правка контакта' : 'Новый контакт';

export const dialogDescription = (dialog: ContactsDialog): string =>
    dialog?.mode === 'edit'
        ? 'Изменения запишутся в контакт Битрикса.'
        : 'Контакт появится в компании клиента и в сделке.';

/** Идентификатор контакта в окне правки; в окне создания его нет. */
export const dialogContactId = (dialog: ContactsDialog): number | null =>
    dialog?.mode === 'edit' ? dialog.contactId : null;
