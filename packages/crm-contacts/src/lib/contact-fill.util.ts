import type { ContactsFillStats, CrmContact } from '../model';

/**
 * Заполненность списка контактов: сколько их, откуда они и у скольких нет
 * телефона или должности. Карточка отчёта показывает эти числа и предупреждает
 * о пробелах.
 */
export const contactsFillStats = (
    contacts: readonly CrmContact[],
): ContactsFillStats => {
    const stats: ContactsFillStats = {
        total: contacts.length,
        onlyDeal: 0,
        onlyCompany: 0,
        both: 0,
        inDeal: 0,
        inCompany: 0,
        withoutPhone: 0,
        withoutPost: 0,
    };

    for (const contact of contacts) {
        if (contact.origin === 'deal') stats.onlyDeal += 1;
        else if (contact.origin === 'company') stats.onlyCompany += 1;
        else stats.both += 1;

        if (!contact.phones.some(phone => phone.value.trim())) {
            stats.withoutPhone += 1;
        }
        if (!contact.post.trim()) stats.withoutPost += 1;
    }

    stats.inDeal = stats.onlyDeal + stats.both;
    stats.inCompany = stats.onlyCompany + stats.both;
    return stats;
};
