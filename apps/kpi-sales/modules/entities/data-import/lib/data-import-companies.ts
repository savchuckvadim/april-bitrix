import type { DataImportPreviewContactView } from '../model/review-types';
import type { DataImportPreviewCompany } from '../model/types';
import { DATA_IMPORT_PREVIEW_TEXT } from './data-import-preview.texts';

type Contact = DataImportPreviewCompany['contacts'][number];

const T = DATA_IMPORT_PREVIEW_TEXT.companies;
const EMPTY = DATA_IMPORT_PREVIEW_TEXT.empty;

/** Текст ячейки: пусто — «—». */
export const cellText = (value: string | null | undefined): string => {
    const text = (value ?? '').trim();
    return text || EMPTY;
};

/** Несколько значений через запятую; нет ни одного — «—». */
export const joinedText = (values: readonly string[]): string =>
    values.length ? values.join(', ') : EMPTY;

/** Телефоны строкой. */
export const phonesText = (phones: readonly { value: string }[]): string =>
    joinedText(phones.map(phone => phone.value));

/**
 * ИНН и что с реквизитом: «7700000009 · Организация»; ИНН есть, а реквизит
 * не создадим — «… · без реквизита»; ИНН нет — «—».
 */
export const innText = (company: DataImportPreviewCompany): string => {
    if (!company.inn) return EMPTY;
    const requisite =
        company.canCreateRequisite && company.requisiteType
            ? T.requisite[company.requisiteType]
            : T.noRequisite;
    return `${company.inn} · ${requisite}`;
};

const CURRENCY_SIGN: Readonly<Record<DataImportPreviewCompany['currency'], string>> = {
    RUB: '₽',
    USD: '$',
    EUR: '€',
    KZT: '₸',
    BYN: 'бел. руб.',
};

/**
 * Сумма компании или контакта с валютой: «12 500,5 ₽»; суммы нет — «—».
 */
export const amountText = ({
    amount,
    currency = 'RUB',
}: Pick<DataImportPreviewContactView, 'amount' | 'currency'>): string => {
    if (amount === null || amount === undefined) return EMPTY;
    const sum = amount.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
    return `${sum} ${CURRENCY_SIGN[currency]}`;
};

/**
 * Как контакт назовётся в Битриксе: ФИО, а без ФИО — то, что подставит
 * запись (должность и «—» или «Контакт»).
 */
export const contactName = (contact: Contact): string =>
    cellText(
        [contact.lastName, contact.name, contact.secondName]
            .map(part => (part ?? '').trim())
            .filter(Boolean)
            .join(' '),
    );
