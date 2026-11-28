import type { ContactFormErrors, ContactOrigin } from '@workspace/crm-contacts';
import type { CrmContactScope } from '../model/types';

/** Есть ли откуда собирать контакты: нужна хотя бы сделка или компания. */
export const hasContactScope = (scope: CrmContactScope): boolean =>
    scope.dealId !== null || scope.companyId !== null;

export const isSameContactScope = (
    a: CrmContactScope | null,
    b: CrmContactScope | null,
): boolean => a?.dealId === b?.dealId && a?.companyId === b?.companyId;

/** Ключ запроса: два одновременных запроса одной пары делят один ответ. */
export const contactScopeKey = (scope: CrmContactScope): string =>
    `${scope.dealId ?? 0}:${scope.companyId ?? 0}`;

/**
 * Источник только что созданного контакта: он создаётся с компанией клиента и
 * привязывается к сделке. Привязка к сделке не удалась, контакт остаётся
 * только в компании.
 */
export const originOfNewContact = (
    scope: CrmContactScope,
    dealLinked: boolean,
): ContactOrigin => {
    const inDeal = scope.dealId !== null && dealLinked;
    const inCompany = scope.companyId !== null;
    if (inDeal && inCompany) return 'both';
    if (inCompany) return 'company';
    return 'deal';
};

/** Первая ошибка формы одной строкой. */
export const firstFormError = (errors: ContactFormErrors): string | null =>
    errors.name ?? errors.phones ?? errors.emails;

/** Сколько привязанных контактов не прочитано: у пользователя нет прав. */
export const hiddenContactsCount = (boundCount: number, readCount: number): number =>
    Math.max(0, boundCount - readCount);

/** Текст ошибки из любого исключения. */
export const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error && error.message ? error.message : fallback;
