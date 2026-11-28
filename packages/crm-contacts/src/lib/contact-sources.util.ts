import type { ContactOrigin } from '../model';

/**
 * Откуда берутся контакты клиента: привязки сделки и привязки компании.
 *
 * Один человек бывает в обоих местах сразу, поэтому списки сливаются без
 * дублей, а у каждого контакта остаётся пометка источника.
 */

/** Числовой id или null: Битрикс отдаёт «0», '' и undefined как «нет связи». */
const toId = (raw: unknown): number | null => {
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
};

/** Уникальные положительные id в порядке появления. */
export const uniqueContactIds = (
    ids: ReadonlyArray<number | string | null | undefined>,
): number[] => {
    const seen = new Set<number>();
    for (const raw of ids) {
        const id = toId(raw);
        if (id !== null) seen.add(id);
    }
    return [...seen];
};

/**
 * id контактов из строк привязки (`crm.deal.contact.items.get`,
 * `crm.company.contact.items.get`: `[{ CONTACT_ID, SORT, … }]`). Ответ
 * не массив или пустой — пустой список.
 */
export const bindingContactIds = (rows: unknown): number[] =>
    uniqueContactIds(
        Array.isArray(rows)
            ? rows.map(
                  row =>
                      (row as { CONTACT_ID?: unknown } | null)?.CONTACT_ID as
                          | number
                          | string
                          | undefined,
              )
            : [],
    );

export interface ContactSourceLists {
    /** Контакты сделки. */
    dealIds: ReadonlyArray<number | string | null | undefined>;
    /** Контакты компании. */
    companyIds: ReadonlyArray<number | string | null | undefined>;
}

export interface MergedContactSources {
    /** Все контакты без дублей: сначала сделки, затем только компании. */
    ids: number[];
    origins: Record<number, ContactOrigin>;
}

/** Слить источники: порядок «сделка, затем компания», у каждого id пометка. */
export const mergeContactSources = ({
    dealIds,
    companyIds,
}: ContactSourceLists): MergedContactSources => {
    const deal = uniqueContactIds(dealIds);
    const company = uniqueContactIds(companyIds);
    const inDeal = new Set(deal);
    const inCompany = new Set(company);

    const ids = uniqueContactIds([...deal, ...company]);
    const origins: Record<number, ContactOrigin> = {};
    for (const id of ids) {
        origins[id] = inDeal.has(id) && inCompany.has(id)
            ? 'both'
            : inDeal.has(id)
              ? 'deal'
              : 'company';
    }
    return { ids, origins };
};
