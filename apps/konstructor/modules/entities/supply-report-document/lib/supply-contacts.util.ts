import {
    contactFullName,
    traitsReportItems,
    type ContactTraitField,
    type ContactTraitReportItem,
    type CrmContact,
} from '@workspace/crm-contacts';

/** Контакт в форме `bxContacts` отчёта: карточка Битрикса и признаки (`fields`), которые читает бэк. */
export type ReportContact = {
    contact: {
        NAME: string;
        POST: string;
        COMMENTS: string;
        PHONE: Array<{ VALUE: string }>;
    };
    fields: ContactTraitReportItem[];
};

/**
 * Контакт сделки или компании → то, что печатает отчёт: ФИО, должность,
 * телефоны, комментарий и заданные признаки. Бэк собирает из признаков
 * статус контакта («Принятие решений: ЛПР»), отметку «Основной пользователь»
 * и частоту звонков.
 */
export const toReportContact = (
    contact: CrmContact,
    traitFields: readonly ContactTraitField[],
): ReportContact => ({
    contact: {
        NAME: contactFullName(contact),
        POST: contact.post,
        COMMENTS: contact.comments,
        PHONE: contact.phones.map(phone => ({ VALUE: phone.value })).filter(phone => phone.VALUE),
    },
    fields: traitsReportItems(contact, traitFields),
});

/** Контакт в форме `bxContacts` заявки RPA: только ID. */
export const toRpaContact = (contact: CrmContact): { ID: string } => ({ ID: String(contact.id) });

/** Файл формы → base64 без data:-префикса (так его ждёт init-supply). */
export const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = String(reader.result ?? '');
            resolve(result.slice(result.indexOf(',') + 1));
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
