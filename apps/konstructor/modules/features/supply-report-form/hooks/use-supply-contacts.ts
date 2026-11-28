'use client';

import {
    contactsCountText,
    contactsGapParts,
    contactsSourceParts,
    hiddenContactsText,
    useCrmContacts,
} from '@/modules/entities/crm-contact';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';

/**
 * Карточка контактов отчёта: заполненность контактов сделки и компании и переход
 * на страницу «Контакты». Пробелы (контакты без телефона и без должности) и
 * скрытые правами контакты видны предупреждением: отчёт уйдёт с тем, что есть.
 */
export const useSupplyContacts = () => {
    const nav = useKonstructorNavigation();
    const crm = useCrmContacts();

    const gaps = contactsGapParts(crm.fill);
    const hidden = hiddenContactsText(crm.hidden);
    const messages = [
        crm.fill.total > 0 && gaps.length ? `Не заполнено: ${gaps.join(', ')}.` : null,
        hidden ? `${hidden}.` : null,
    ].filter((message): message is string => message !== null);

    const isReady = !crm.isLoading && !crm.isFailed;

    return {
        isLoading: crm.isLoading,
        isFailed: crm.isFailed,
        isEmpty: isReady && crm.fill.total === 0,
        countText: contactsCountText(crm.fill.total),
        sourceParts: contactsSourceParts(crm.fill),
        // пустой список для отчёта тоже предупреждение: раздел контактов будет пустым
        state: isReady && (messages.length > 0 || crm.fill.total === 0) ? ('warning' as const) : undefined,
        message: isReady && messages.length ? messages.join(' ') : null,
        toContacts: () => nav.to(ROUTE_KONSTRUCTOR.CONTACTS),
        reload: crm.reload,
    };
};
