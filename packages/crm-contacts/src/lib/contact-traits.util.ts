// подпути пакета pbx: корневой индекс тянет RTK Query и JS-модули api, для ключа поля и типа хватает подпутей
import { ufKey } from '@workspace/pbx/resolve';
import type { PBXField } from '@workspace/pbx/portal-types';
import type {
    ContactTraitField,
    ContactTraitOption,
    CrmContact,
} from '../model';
import {
    CONTACT_TRAIT_CODES,
    TRAIT_SELECTABLE_TYPES,
    isContactTraitCode,
} from './contact-trait-codes';

/**
 * Признаки контакта по слепку портала (доктрина «код → Portal → bitrixId»):
 * ключ поля контакта берётся из слепка. Код в верхнем регистре на портале, где
 * bitrixId отличается от кода, дал бы неверный ключ: значение стоит, а
 * приложение показывает «не задано».
 */

/** Значение, которое Битрикс отдаёт для «не задано» у списка. */
const isEmptyValue = (value: unknown): boolean =>
    value === undefined ||
    value === null ||
    value === '' ||
    value === 0 ||
    value === '0';

/**
 * Поля слепка контакта → признаки. Берутся девять известных кодов, у которых
 * есть значения для выбора; порядок как у `CONTACT_TRAIT_CODES`.
 */
export const toTraitFields = (
    portalFields: PBXField[] | null | undefined,
): ContactTraitField[] => {
    const order = new Map<string, number>(
        CONTACT_TRAIT_CODES.map((code, index) => [code, index]),
    );
    return (portalFields ?? [])
        .filter(
            field =>
                isContactTraitCode(field.code) &&
                TRAIT_SELECTABLE_TYPES.includes(field.type) &&
                (field.items?.length ?? 0) > 0,
        )
        .map(
            (field): ContactTraitField => ({
                code: field.code,
                key: ufKey(field),
                name: field.name || field.title || field.code,
                title: field.title || field.name || field.code,
                type: field.type,
                options: field.items.map(
                    (item): ContactTraitOption => ({
                        code: item.code,
                        name: item.name || item.title || item.code,
                        title: item.title || item.name || item.code,
                        bitrixId: item.bitrixId,
                    }),
                ),
            }),
        )
        .sort(
            (a, b) =>
                (order.get(a.code) ?? 0) - (order.get(b.code) ?? 0),
        );
};

/** Ключи признаков для `select` запроса контактов. */
export const traitSelectKeys = (fields: readonly ContactTraitField[]): string[] =>
    fields.map(field => field.key);

/**
 * Выбранные значения признаков из сырого контакта: код признака → код
 * значения. Значение, которого нет в списке портала, читается как «не задано».
 */
export const readTraits = (
    raw: Record<string, unknown>,
    fields: readonly ContactTraitField[],
): Record<string, string> => {
    const traits: Record<string, string> = {};
    for (const field of fields) {
        const stored = raw[field.key];
        const option = isEmptyValue(stored)
            ? undefined
            : field.options.find(
                  item => String(item.bitrixId) === String(stored),
              );
        traits[field.code] = option?.code ?? '';
    }
    return traits;
};

/** Выбранное значение признака контакта или null. */
export const traitOption = (
    field: ContactTraitField,
    traits: Record<string, string>,
): ContactTraitOption | null => {
    const code = traits[field.code];
    return code ? (field.options.find(item => item.code === code) ?? null) : null;
};

/**
 * Что писать в поле контакта: id значения в Битриксе, пустая строка очищает
 * поле. Код, которого нет в списке, тоже очищает: записать то, чего не
 * существует, нельзя.
 */
export const traitWriteValue = (
    field: ContactTraitField,
    optionCode: string,
): string | number => {
    const option = field.options.find(item => item.code === optionCode);
    return option ? option.bitrixId : '';
};

/**
 * Признаки в форме, которую читает бэк отчёта о поставке
 * (`bxContacts[].fields`): `{ field: { code, title }, current: { code, title } }`.
 * Не заданные признаки в отчёт не идут.
 */
export interface ContactTraitReportItem {
    field: { code: string; title: string };
    current: { code: string; title: string };
}

export const traitsReportItems = (
    contact: Pick<CrmContact, 'traits'>,
    fields: readonly ContactTraitField[],
): ContactTraitReportItem[] =>
    fields.flatMap(field => {
        const option = traitOption(field, contact.traits);
        return option
            ? [
                  {
                      field: { code: field.code, title: field.title },
                      current: { code: option.code, title: option.title },
                  },
              ]
            : [];
    });
