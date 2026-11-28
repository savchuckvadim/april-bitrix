import { describe, expect, it } from 'vitest';
import { blankContactDraft } from '@workspace/crm-contacts';
import {
    dialogContactId,
    dialogDescription,
    dialogTitle,
    type ContactsDialog,
} from '../contacts-dialog.util';

const draft = blankContactDraft([]);

describe('окно страницы «Контакты»', () => {
    it('закрытое окно: id нет', () => {
        expect(dialogContactId(null)).toBeNull();
    });

    it('создание: свой заголовок, id нет', () => {
        const dialog: ContactsDialog = { mode: 'create', draft };
        expect(dialogTitle(dialog)).toBe('Новый контакт');
        expect(dialogDescription(dialog)).toContain('в сделке');
        expect(dialogContactId(dialog)).toBeNull();
    });

    it('правка: заголовок и id контакта', () => {
        const dialog: ContactsDialog = { mode: 'edit', contactId: 12, draft };
        expect(dialogTitle(dialog)).toBe('Правка контакта');
        expect(dialogDescription(dialog)).toContain('контакт Битрикса');
        expect(dialogContactId(dialog)).toBe(12);
    });
});
