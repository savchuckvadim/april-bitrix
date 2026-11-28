import type { FillProgress } from '../../contract-document';
import type { SupplyFormItem } from '../model/dto';
import type { SupplyContact } from '../model/types';
import { missingSupplyFields } from './supply-form.util';

/** Блоки экрана «Отчёт о поставке», которые считаются в чек-листе итога. */
export type SupplyReadinessId = 'deal' | 'requisites' | 'contacts' | 'supply';

/** Строка чек-листа итога. */
export interface SupplyReadinessRow {
    id: SupplyReadinessId;
    label: string;
    /** Блок готов: обязательные поля заполнены (у контактов есть контакты и у каждого телефон) */
    isDone: boolean;
    /** Текст строки: «заполнено 3 из 9», «не выбраны», «2 контакта, без телефона: 1» */
    text: string;
}

/** Контакты сделки в чек-листе: сколько их и у скольких нет телефона. */
export interface ContactsProgress {
    total: number;
    withoutPhone: number;
}

export interface SupplyReadinessInput {
    /** Обязательные поля «Сделка и поставка» */
    deal: FillProgress;
    /** Обязательные поля реквизита; null — реквизит не выбран */
    requisites: FillProgress | null;
    /** Обязательные видимые поля формы «Поставка» */
    supply: FillProgress;
    contacts: ContactsProgress;
}

const LABEL: Record<SupplyReadinessId, string> = {
    deal: 'Сделка и поставка',
    requisites: 'Реквизиты',
    contacts: 'Контакты',
    supply: 'Поставка',
};

export const SUPPLY_REQUISITES_NOT_CHOSEN = 'не выбраны';
export const SUPPLY_CONTACTS_EMPTY = 'контактов нет';

const fillText = ({ filled, total }: FillProgress): string => `заполнено ${filled} из ${total}`;

/** «1 контакт», «2 контакта», «5 контактов». */
export const contactsWord = (count: number): string => {
    const tail = count % 100;
    if (tail >= 11 && tail <= 14) return `${count} контактов`;
    const last = count % 10;
    if (last === 1) return `${count} контакт`;
    if (last >= 2 && last <= 4) return `${count} контакта`;
    return `${count} контактов`;
};

/** Обязательные видимые поля формы «Поставка»: сколько их и сколько заполнено. */
export const supplyFormProgress = (
    visible: readonly SupplyFormItem[],
    files: Record<string, unknown>,
): FillProgress => {
    const required = visible.filter(item => item.isRequired);
    return { filled: required.length - missingSupplyFields([...required], files).length, total: required.length };
};

/** Контакты сделки: общее число и сколько без телефона. */
export const contactsProgress = (contacts: readonly SupplyContact[]): ContactsProgress => ({
    total: contacts.length,
    withoutPhone: contacts.filter(contact => !contact.PHONE.some(phone => phone.trim())).length,
});

const progressRow = (id: SupplyReadinessId, progress: FillProgress): SupplyReadinessRow[] =>
    progress.total > 0
        ? [{ id, label: LABEL[id], isDone: progress.filled === progress.total, text: fillText(progress) }]
        : [];

const requisitesRow = (progress: FillProgress | null): SupplyReadinessRow[] =>
    progress === null
        ? [{ id: 'requisites', label: LABEL.requisites, isDone: false, text: SUPPLY_REQUISITES_NOT_CHOSEN }]
        : progressRow('requisites', progress);

const contactsRow = ({ total, withoutPhone }: ContactsProgress): SupplyReadinessRow => ({
    id: 'contacts',
    label: LABEL.contacts,
    isDone: total > 0 && withoutPhone === 0,
    text:
        total === 0
            ? SUPPLY_CONTACTS_EMPTY
            : withoutPhone > 0
              ? `${contactsWord(total)}, без телефона: ${withoutPhone}`
              : contactsWord(total),
});

/**
 * Чек-лист готовности отчёта: по каждому блоку с обязательными полями строка
 * «заполнено N из M», у блока без обязательных полей строки нет. Реквизит,
 * который не выбран, считается неготовым без счёта. Порядок строк — порядок
 * блоков на экране.
 */
export const buildSupplyReadiness = (input: SupplyReadinessInput): SupplyReadinessRow[] => [
    ...progressRow('deal', input.deal),
    ...requisitesRow(input.requisites),
    contactsRow(input.contacts),
    ...progressRow('supply', input.supply),
];

/** Равенство чек-листов для useAppSelector: селектор собирает строки заново на каждый вызов. */
export const supplyReadinessEqual = (
    left: readonly SupplyReadinessRow[],
    right: readonly SupplyReadinessRow[],
): boolean =>
    left.length === right.length &&
    left.every(
        (row, index) =>
            row.id === right[index]?.id && row.isDone === right[index]?.isDone && row.text === right[index]?.text,
    );
