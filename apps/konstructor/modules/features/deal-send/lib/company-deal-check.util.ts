import type { CompanyDealLookup } from '@/modules/app/lib/initialize/app-init/company-entry.util';

/** Поиск сделок компании не прошёл: создавать нельзя, вторая открытая сделка недопустима. */
export const COMPANY_DEAL_CHECK_FAILED = 'Не удалось проверить сделки компании: нажмите ⟳ и повторите';

/** У компании уже есть открытая сделка: конструктор её откроет после ⟳. */
export const companyDealExistsText = (dealId: number): string =>
    `У компании уже есть открытая сделка № ${dealId}: нажмите ⟳, чтобы открыть её`;

/**
 * Итог проверки перед созданием сделки: текст отказа или null — создаём.
 * Создавать можно, только когда поиск прошёл и открытой сделки нет. Сделку этой
 * же попытки (Битрикс создал её, а ответ не дошёл) препятствием не считаем: бэк
 * узнает её по ключу и вернёт, вторую не заведёт.
 */
export const companyDealRefusal = (lookup: CompanyDealLookup, requestKey: string): string | null => {
    if (lookup.kind === 'unknown') return COMPANY_DEAL_CHECK_FAILED;
    if (lookup.kind === 'none' || lookup.originId === requestKey) return null;
    return companyDealExistsText(lookup.dealId);
};
