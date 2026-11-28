import type {
    ContactDraft,
    ContactDraftPatch,
    ContactTraitField,
    ContactWriteFields,
    CrmContact,
} from '../model';
import { traitWriteValue } from './contact-traits.util';
import {
    DEFAULT_MULTI_VALUE_TYPE,
    diffMultiValues,
    multiValuesForCreate,
} from './multi-value.util';
import { normalizePhone } from './contact-validate.util';

/**
 * Что отправить в Битрикс при создании и правке контакта. Чистые функции:
 * сам вызов делает приложение.
 */

type ScalarKey = 'lastName' | 'name' | 'secondName' | 'post' | 'comments';

/** Поле формы → поле Битрикса. */
const SCALAR_FIELDS: ReadonlyArray<
    readonly [ScalarKey, 'LAST_NAME' | 'NAME' | 'SECOND_NAME' | 'POST' | 'COMMENTS']
> = [
    ['lastName', 'LAST_NAME'],
    ['name', 'NAME'],
    ['secondName', 'SECOND_NAME'],
    ['post', 'POST'],
    ['comments', 'COMMENTS'],
];

export interface ContactCreateContext {
    /** Компания клиента: контакт появится и в её списке. */
    companyId?: number | null;
    /** Ответственный. */
    assignedById?: number | null;
}

/**
 * Поля `crm.contact.add`. Края значений обрезаются перед отправкой: скопированное
 * из письма приходит с пробелами, а резать на каждом нажатии значит не дать
 * поставить пробел между именем и фамилией. Пустое
 * не отправляется вовсе: Битрикс запишет пустое значение, и потом непонятно,
 * есть оно или нет.
 */
export const buildContactCreate = (
    draft: ContactDraft,
    traitFields: readonly ContactTraitField[],
    context: ContactCreateContext = {},
): ContactWriteFields => {
    const fields: ContactWriteFields = {};

    for (const [formKey, bxKey] of SCALAR_FIELDS) {
        const value = draft[formKey].trim();
        if (value) fields[bxKey] = value;
    }

    const phones = multiValuesForCreate(draft.phones, 'phone');
    if (phones) fields.PHONE = phones;
    const emails = multiValuesForCreate(draft.emails, 'email');
    if (emails) fields.EMAIL = emails;

    for (const field of traitFields) {
        const chosen = draft.traits[field.code] ?? '';
        if (chosen) fields[field.key as `UF_${string}`] = traitWriteValue(field, chosen);
    }

    if (context.companyId) fields.COMPANY_ID = context.companyId;
    if (context.assignedById) fields.ASSIGNED_BY_ID = context.assignedById;
    return fields;
};

/**
 * Поля `crm.contact.update`: только то, что изменилось по сравнению с
 * `current`. Ничего не изменилось — пустой объект: запрос не нужен.
 *
 * Мультиполя идут с `ID` записей (иначе Битрикс копит дубли), признаки это id
 * выбранного значения или пустая строка при очистке.
 */
export const buildContactUpdate = (
    current: CrmContact,
    patch: ContactDraftPatch,
    traitFields: readonly ContactTraitField[],
): ContactWriteFields => {
    const fields: ContactWriteFields = {};

    for (const [formKey, bxKey] of SCALAR_FIELDS) {
        const next = patch[formKey];
        if (next === undefined) continue;
        const value = next.trim();
        if (value !== current[formKey]) fields[bxKey] = value;
    }

    if (patch.phones) {
        const phones = diffMultiValues(current.phones, patch.phones, {
            normalize: normalizePhone,
            defaultType: DEFAULT_MULTI_VALUE_TYPE,
        });
        if (phones) fields.PHONE = phones;
    }
    if (patch.emails) {
        const emails = diffMultiValues(current.emails, patch.emails);
        if (emails) fields.EMAIL = emails;
    }

    if (patch.traits) {
        for (const field of traitFields) {
            const next = patch.traits[field.code];
            if (next === undefined) continue;
            if (next !== (current.traits[field.code] ?? '')) {
                fields[field.key as `UF_${string}`] = traitWriteValue(field, next);
            }
        }
    }

    return fields;
};

export const isEmptyWrite = (fields: ContactWriteFields): boolean =>
    Object.keys(fields).length === 0;
