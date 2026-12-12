import type { DataImportPreviewCompany } from '@/modules/entities/data-import';

type Contact = DataImportPreviewCompany['contacts'][number];

/**
 * Строка контакта в предпросмотре: ФИО (как запишется в Битрикс), должность,
 * телефоны и почты через запятую. Пустые части пропускаются.
 */
export const contactLine = (contact: Contact): string => {
    const name = [contact.lastName, contact.name, contact.secondName]
        .map(part => (part ?? '').trim())
        .filter(Boolean)
        .join(' ');
    const reach = [...contact.phones.map(phone => phone.value), ...contact.emails].join(', ');
    return [name, contact.position, reach].filter(part => part && part.trim()).join(' · ');
};
