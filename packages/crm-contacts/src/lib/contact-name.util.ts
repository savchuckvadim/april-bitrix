import type { CrmContact } from '../model';

type NameParts = Pick<CrmContact, 'lastName' | 'name' | 'secondName'>;

/** «Фамилия Имя Отчество» без пустых частей. */
export const contactFullName = (parts: NameParts): string =>
    [parts.lastName, parts.name, parts.secondName]
        .map(part => part.trim())
        .filter(Boolean)
        .join(' ');

/** Имя для списка: ФИО; у безымянного контакта его номер. */
export const contactDisplayName = (
    contact: NameParts & Pick<CrmContact, 'id'>,
): string => contactFullName(contact) || `Контакт ${contact.id}`;

/** Две буквы для аватара: первые буквы фамилии и имени (или первых двух слов). */
export const contactInitials = (
    contact: NameParts & Pick<CrmContact, 'id'>,
): string => {
    const words = contactFullName(contact).split(' ').filter(Boolean);
    const letters = words.slice(0, 2).map(word => word.charAt(0));
    return letters.join('').toUpperCase() || '?';
};
