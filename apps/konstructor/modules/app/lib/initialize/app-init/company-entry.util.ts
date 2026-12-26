import {
    getSalesFunnelScope,
    loadPortalSnapshot,
    type SalesFunnelScope,
} from '@/modules/entities/portal';
import { listOpenCompanyDeals } from '../../services/bx-company-entry.service';
import { pickCompanyDeal } from './placement-entity.util';

/**
 * Воронка «ОП Основная» из слепка портала. Слепок идёт тем же swrCache, что и
 * initPortal после setAppData, поэтому второй раз он берётся уже из кэша.
 * Слепок не загрузился или воронки на портале нет — null.
 */
export const loadSalesFunnel = async (
    domain: string,
): Promise<SalesFunnelScope | null> => {
    try {
        const { value: portal } = await loadPortalSnapshot(domain);
        return getSalesFunnelScope(portal);
    } catch (error) {
        console.warn('app-init: слепок портала недоступен', error);
        return null;
    }
};

/**
 * Итог поиска открытой сделки компании:
 *  - found — сделка есть;
 *  - none — поиск прошёл, подходящей сделки нет: конструктор работает на
 *    компании без сделки, экспресс-счёт может создать её сам;
 *  - unknown — слепок портала или воронка недоступны, список сделок не
 *    прочитался: работаем на компании, но сделку экспресс-счёт не создаёт, иначе
 *    рядом с существующей появилась бы вторая открытая.
 */
export type CompanyDealLookup = { kind: 'found'; dealId: number } | { kind: 'none' } | { kind: 'unknown' };

/**
 * Вход из карточки компании: открытая сделка «ОП Основная» (самая свежая из
 * нескольких), ответственный не важен.
 *
 * Слепок портала запрашивается у нашего бэка, ему нужен токен сессии портала:
 * поэтому сначала ждём `sessionReady`.
 */
export const lookupCompanyDeal = async (
    companyId: number,
    domain: string,
    sessionReady: Promise<unknown>,
): Promise<CompanyDealLookup> => {
    await sessionReady;
    const funnel = await loadSalesFunnel(domain);
    if (!funnel) return { kind: 'unknown' };
    const deals = await listOpenCompanyDeals(companyId, funnel.categoryId);
    if (!deals) return { kind: 'unknown' };
    const deal = pickCompanyDeal(deals, funnel);
    return deal ? { kind: 'found', dealId: Number(deal.ID) } : { kind: 'none' };
};
