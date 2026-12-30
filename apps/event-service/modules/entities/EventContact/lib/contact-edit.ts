import type { IBXMultiField } from '@workspace/bitrix';
import { EV_CONTACT_PROP } from '../type/event-contact-type';
import type { PBXContactStateItem } from '../type/pbx-contact-type';
import { validateInput } from '../util/contact-util';
import { getFirstRecord } from './contact-view';

/** Поля окна правки: что в них сейчас написано. */
export interface ContactDraft {
    NAME: string;
    LAST_NAME: string;
    POST: string;
    PHONE: string;
    EMAIL: string;
    COMMENTS: string;
}

/** Поля для `crm.contact.update`: только изменённые. */
export type ContactChanges = Partial<
    Pick<PBXContactStateItem, keyof ContactDraft>
>;

export type ContactDraftErrors = Partial<Record<keyof ContactDraft, string>>;

const TEXT_PROPS = ['NAME', 'LAST_NAME', 'POST', 'COMMENTS'] as const;
const RECORD_PROPS = ['PHONE', 'EMAIL'] as const;

export const getContactDraft = (
    contact: PBXContactStateItem,
): ContactDraft => ({
    NAME: contact.NAME ?? '',
    LAST_NAME: contact.LAST_NAME ?? '',
    POST: contact.POST ?? '',
    PHONE: getFirstRecord(contact.PHONE)?.VALUE ?? '',
    EMAIL: getFirstRecord(contact.EMAIL)?.VALUE ?? '',
    COMMENTS: contact.COMMENTS ?? '',
});

/**
 * Без `ID` Битрикс не заменит запись, а добавит рядом вторую; пустое значение
 * с `ID` её удаляет. Тип записи («мобильный», «рабочий») остаётся прежним.
 */
const getRecordChange = (
    record: IBXMultiField | undefined,
    value: string,
): IBXMultiField[] =>
    record
        ? [{ ID: record.ID, VALUE_TYPE: record.VALUE_TYPE, VALUE: value }]
        : [{ VALUE: value }];

/** Что отправить на портал; ничего не поменяли — пустой объект. */
export const getContactChanges = (
    contact: PBXContactStateItem,
    draft: ContactDraft,
): ContactChanges => {
    const saved = getContactDraft(contact);
    const isChanged = (prop: keyof ContactDraft) =>
        draft[prop].trim() !== saved[prop].trim();
    const changes: ContactChanges = {};

    TEXT_PROPS.filter(isChanged).forEach(prop => {
        changes[prop] = draft[prop].trim();
    });
    RECORD_PROPS.filter(isChanged).forEach(prop => {
        changes[prop] = getRecordChange(
            getFirstRecord(contact[prop]),
            draft[prop].trim(),
        );
    });
    return changes;
};

const hasName = ({ NAME, LAST_NAME }: ContactDraft): boolean =>
    Boolean(NAME.trim() || LAST_NAME.trim());

/** Проверяется только изменённое: чужую старую почту чинить не заставляем. */
export const getDraftErrors = (
    contact: PBXContactStateItem,
    draft: ContactDraft,
): ContactDraftErrors => {
    const { EMAIL } = getContactChanges(contact, draft);
    const isNameErased = hasName(getContactDraft(contact)) && !hasName(draft);

    return {
        NAME: isNameErased ? 'Напишите имя контакта' : '',
        EMAIL:
            EMAIL && draft.EMAIL.trim()
                ? validateInput(draft.EMAIL.trim(), EV_CONTACT_PROP.EMAIL)
                : '',
    };
};
