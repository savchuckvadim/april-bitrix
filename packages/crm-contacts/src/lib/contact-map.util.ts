import type {
    ContactOrigin,
    ContactTraitField,
    CrmContact,
} from '../model';
import { readTraits, traitSelectKeys } from './contact-traits.util';
import { toMultiValues, type RawMultiField } from './multi-value.util';

/**
 * Контакт из Битрикса в том объёме, который читает пакет. Подходит строка
 * `crm.contact.list` как есть (`IBXContact` из `@workspace/bitrix`).
 */
export interface RawContact {
    ID?: number | string;
    NAME?: string;
    LAST_NAME?: string;
    SECOND_NAME?: string;
    POST?: string;
    COMMENTS?: string;
    PHONE?: RawMultiField[];
    EMAIL?: RawMultiField[];
    COMPANY_ID?: number | string;
}

/** Поля, которые просим у `crm.contact.list`, кроме признаков. */
export const CONTACT_BASE_SELECT: readonly string[] = [
    'ID',
    'NAME',
    'LAST_NAME',
    'SECOND_NAME',
    'POST',
    'COMMENTS',
    'PHONE',
    'EMAIL',
    'COMPANY_ID',
];

/**
 * Что просить у `crm.contact.list`: базовые поля и ключи признаков.
 * Без перечисления Битрикс не отдаёт ни мультиполя, ни пользовательские поля.
 */
export const contactSelect = (
    traitFields: readonly ContactTraitField[],
): string[] => [...CONTACT_BASE_SELECT, ...traitSelectKeys(traitFields)];

const text = (value: unknown): string =>
    typeof value === 'string' ? value : value == null ? '' : String(value);

/** Сырой контакт Битрикса → контакт экрана. */
export const toCrmContact = (
    raw: RawContact,
    traitFields: readonly ContactTraitField[],
    origin: ContactOrigin,
): CrmContact => ({
    id: Number(raw.ID),
    lastName: text(raw.LAST_NAME),
    name: text(raw.NAME),
    secondName: text(raw.SECOND_NAME),
    post: text(raw.POST),
    comments: text(raw.COMMENTS),
    phones: toMultiValues(raw.PHONE),
    emails: toMultiValues(raw.EMAIL),
    // ключи признаков (`UF_CRM_…`) заранее не известны, читаем по имени из слепка
    traits: readTraits(raw as unknown as Record<string, unknown>, traitFields),
    origin,
});
