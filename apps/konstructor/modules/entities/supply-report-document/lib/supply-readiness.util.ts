import type { ContactsFillStats } from '@workspace/crm-contacts';
import type { FillProgress } from '../../contract-document';
import { contactsCountText, contactsGapParts } from '../../crm-contact/lib/contacts-fill-view.util';
import type { CrmContactsLoadState } from '../../crm-contact/lib/crm-contacts-load-state.util';
import type { SupplyFormItem } from '../model/dto';
import { missingSupplyFields } from './supply-form.util';

/** Блоки экрана «Отчёт о поставке», которые считаются в чек-листе итога. */
export type SupplyReadinessId = 'deal' | 'company' | 'requisites' | 'contacts' | 'supply';

/** Строка чек-листа итога. */
export interface SupplyReadinessRow {
    id: SupplyReadinessId;
    label: string;
    /** Блок готов: обязательные поля заполнены (у контактов они есть, и у каждого телефон и должность) */
    isDone: boolean;
    /** Текст строки: «заполнено 3 из 9», «не выбраны», «2 контакта, без телефона 1» */
    text: string;
}

/**
 * Контакты в чек-листе: те же загрузка и заполненность, что показывает карточка
 * контактов (слайс crm-contact), без собственного подсчёта.
 */
export interface ContactsReadinessInput {
    loadState: CrmContactsLoadState;
    fill: ContactsFillStats;
}

export interface SupplyReadinessInput {
    /** Обязательные поля «Сделка и поставка» */
    deal: FillProgress;
    /** Обязательные поля компании, которые включил портал */
    company: FillProgress;
    /** Обязательные поля реквизита; null — реквизит не выбран */
    requisites: FillProgress | null;
    /** Обязательные видимые поля формы «Поставка» */
    supply: FillProgress;
    contacts: ContactsReadinessInput;
}

const LABEL: Record<SupplyReadinessId, string> = {
    deal: 'Сделка и поставка',
    company: 'Клиент',
    requisites: 'Реквизиты',
    contacts: 'Контакты',
    supply: 'Поставка',
};

export const SUPPLY_REQUISITES_NOT_CHOSEN = 'не выбраны';
export const SUPPLY_CONTACTS_EMPTY = 'контактов нет';
export const SUPPLY_CONTACTS_LOADING = 'загружаются';
export const SUPPLY_CONTACTS_FAILED = 'не загружены';

const fillText = ({ filled, total }: FillProgress): string => `заполнено ${filled} из ${total}`;

/** Обязательные видимые поля формы «Поставка»: сколько их и сколько заполнено. */
export const supplyFormProgress = (
    visible: readonly SupplyFormItem[],
    files: Record<string, unknown>,
): FillProgress => {
    const required = visible.filter(item => item.isRequired);
    return { filled: required.length - missingSupplyFields([...required], files).length, total: required.length };
};

const progressRow = (id: SupplyReadinessId, progress: FillProgress): SupplyReadinessRow[] =>
    progress.total > 0
        ? [{ id, label: LABEL[id], isDone: progress.filled === progress.total, text: fillText(progress) }]
        : [];

const requisitesRow = (progress: FillProgress | null): SupplyReadinessRow[] =>
    progress === null
        ? [{ id: 'requisites', label: LABEL.requisites, isDone: false, text: SUPPLY_REQUISITES_NOT_CHOSEN }]
        : progressRow('requisites', progress);

/**
 * Строка «Контакты»: число контактов и пробелы теми же словами, что в карточке
 * («3 контакта, без телефона 1, без должности 2»). Готова, когда контакты есть и
 * карточка не предупреждает о пробелах. Пока контакты грузятся или не
 * загрузились, строка не готова и числа не называет.
 */
const contactsRow = ({ loadState, fill }: ContactsReadinessInput): SupplyReadinessRow => {
    const row = (isDone: boolean, text: string): SupplyReadinessRow => ({
        id: 'contacts',
        label: LABEL.contacts,
        isDone,
        text,
    });
    if (loadState === 'loading') return row(false, SUPPLY_CONTACTS_LOADING);
    if (loadState === 'failed') return row(false, SUPPLY_CONTACTS_FAILED);
    if (fill.total === 0) return row(false, SUPPLY_CONTACTS_EMPTY);
    const gaps = contactsGapParts(fill);
    return row(gaps.length === 0, [contactsCountText(fill.total), ...gaps].join(', '));
};

/**
 * Чек-лист готовности отчёта: по каждому блоку с обязательными полями строка
 * «заполнено N из M», у блока без обязательных полей строки нет. Реквизит,
 * который не выбран, считается неготовым без счёта. Порядок строк — порядок
 * блоков на экране.
 */
export const buildSupplyReadiness = (input: SupplyReadinessInput): SupplyReadinessRow[] => [
    ...progressRow('deal', input.deal),
    ...progressRow('company', input.company),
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
