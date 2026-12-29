import type { ComboboxOption } from '@workspace/april-ui/fields';
import type { IBXMultiField } from '@workspace/bitrix';
import type {
    PBXContactFieldData,
    PBXContactStateItem,
} from '../type/pbx-contact-type';

/** Характеристика контакта: «Принятие решений: ЛПР». */
export interface ContactTrait {
    code: string;
    name: string;
    value: string;
}

/** Имя и фамилия одной строкой; у безымянного контакта — его номер. */
export const contactName = ({
    ID,
    NAME,
    LAST_NAME,
}: PBXContactStateItem): string =>
    [NAME, LAST_NAME]
        .map(part => part?.trim())
        .filter(Boolean)
        .join(' ') || `Контакт #${ID}`;

/** Телефонов и адресов у контакта бывает несколько: в форме виден первый. */
export const getFirstRecord = (
    records?: IBXMultiField[],
): IBXMultiField | undefined => records?.find(({ VALUE }) => VALUE?.trim());

export const getContactOptions = (
    contacts: PBXContactStateItem[],
): ComboboxOption[] =>
    contacts.map(contact => ({
        value: String(contact.ID),
        label: contactName(contact),
        hint: contact.POST,
        keywords: [
            getFirstRecord(contact.PHONE)?.VALUE ?? '',
            getFirstRecord(contact.EMAIL)?.VALUE ?? '',
            // Строки тёзок без ID одинаковы: список выделял бы их вместе,
            // и стрелками с клавиатуры дальше было бы не пройти.
            String(contact.ID),
        ],
    }));

/** Отдел в начале названия («ОРК Принятие решений») внутри отдела лишний. */
const DEPARTMENT_PREFIX = /^\s*(ОРК|ОП)\s+/i;

const getTrait = ({ field, current }: PBXContactFieldData): ContactTrait => {
    const name = field.name.replace(DEPARTMENT_PREFIX, '');
    const value = typeof current === 'object' ? current?.name : String(current);

    return {
        code: field.code,
        name,
        // У отметки единственное значение повторяет её же название.
        value: value === name ? 'да' : value,
    };
};

/** Только заполненные характеристики. */
export const getContactTraits = (
    fields: PBXContactFieldData[],
): ContactTrait[] => fields.map(getTrait).filter(({ value }) => value);
