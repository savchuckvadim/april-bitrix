import { isBaseSalesDeal, type RelatedDeal } from '@/modules/entities/RelatedCrm';

/**
 * Открытая «ОП Основная» клиента — любого ответственного (решение владельца
 * 09.12.2026). Есть такая — «Преобразовать в работу» новую сделку не создаёт,
 * а присоединяет лид к ней (бэк: CompanyWorkService в lead-to-work), поэтому
 * и кнопка называется «Присоединить к текущей работе».
 */
export const findOpenCompanyWork = (
    deals: ReadonlyArray<RelatedDeal>,
): RelatedDeal | null =>
    deals.find(deal => !deal.closed && isBaseSalesDeal(deal)) ?? null;
