import type { SupplyReadinessId } from '@/modules/entities/supply-report-document';
import { scrollToAnchor } from '@/modules/shared/lib/scroll-to-anchor.util';

/** Якоря блоков экрана «Отчёт о поставке»: строка чек-листа в итоге прокручивает к своему блоку. */
export const SUPPLY_REPORT_ANCHOR: Record<SupplyReadinessId, string> = {
    deal: 'supply-block-deal',
    company: 'supply-block-company',
    requisites: 'supply-block-requisites',
    contacts: 'supply-block-contacts',
    supply: 'supply-block-supply',
};

/** Прокрутить экран к блоку; нет блока на странице — ничего не делаем. */
export const scrollToSupplyBlock = (id: SupplyReadinessId): void => scrollToAnchor(SUPPLY_REPORT_ANCHOR[id]);
