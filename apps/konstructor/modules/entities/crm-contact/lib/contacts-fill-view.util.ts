import type { ContactsFillStats } from '@workspace/crm-contacts';
import { pluralRu } from '@/modules/shared/lib/plural';

const CONTACT_FORMS = ['контакт', 'контакта', 'контактов'] as const;

/** «3 контакта». */
export const contactsCountText = (count: number): string =>
    `${count} ${pluralRu(count, CONTACT_FORMS)}`;

/**
 * Откуда контакты: «в сделке 4», «в компании 6», «в обоих местах 3». Число
 * «в обоих» нужно, чтобы сумма двух первых не читалась как общее число.
 */
export const contactsSourceParts = (fill: ContactsFillStats): string[] => {
    const parts = [`в сделке ${fill.inDeal}`, `в компании ${fill.inCompany}`];
    if (fill.both > 0) parts.push(`в обоих местах ${fill.both}`);
    return parts;
};

/** Чего не хватает: контакты без телефона и без должности. Заполнено всё, список пуст. */
export const contactsGapParts = (fill: ContactsFillStats): string[] => {
    const parts: string[] = [];
    if (fill.withoutPhone > 0) parts.push(`без телефона ${fill.withoutPhone}`);
    if (fill.withoutPost > 0) parts.push(`без должности ${fill.withoutPost}`);
    return parts;
};

/**
 * Контакты, привязанные к сделке или компании, но недоступные пользователю
 * по правам Битрикса: их нет ни в списке, ни в отчёте.
 */
export const hiddenContactsText = (hidden: number): string | null =>
    hidden > 0
        ? `${contactsCountText(hidden)} скрыто правами Битрикса, в список и отчёт не попадает`
        : null;
