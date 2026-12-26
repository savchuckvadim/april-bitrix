import type { CompanyDealLookup } from '@/modules/app/lib/initialize/app-init/company-entry.util';

/** Поиск сделок компании не прошёл: создавать нельзя, вторая открытая сделка недопустима. */
export const COMPANY_DEAL_CHECK_FAILED = 'Не удалось проверить сделки компании: нажмите ⟳ и повторите';

/** У компании уже есть открытая сделка: конструктор её откроет после ⟳. */
export const companyDealExistsText = (dealId: number): string =>
    `У компании уже есть открытая сделка № ${dealId}: нажмите ⟳, чтобы открыть её`;

/**
 * Итог проверки перед созданием сделки: текст отказа или null — создаём.
 * Создавать можно, только когда поиск прошёл и открытой сделки нет.
 */
export const companyDealRefusal = (lookup: CompanyDealLookup): string | null => {
    if (lookup.kind === 'found') return companyDealExistsText(lookup.dealId);
    return lookup.kind === 'unknown' ? COMPANY_DEAL_CHECK_FAILED : null;
};
