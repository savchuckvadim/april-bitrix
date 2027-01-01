import type { IBxRpaStage } from '@workspace/bitrix';
// чистый модуль, не баррель: баррель portal тянет хуки → app → UI (react-pdf в тестах)
import { getRpaFieldId, getRpaSupplyTypeId, hasRpaSupplyField } from '../../portal/lib/portal-util';
import type { Portal } from '../../portal/model/dto';

/**
 * Фильтр rpa.item.list: заявки сделки, не закрытые (легаси getRpaStagesFilter).
 * В следующем периоде отдела сервиса — ещё и по его элементу смарта: заявку
 * действующего комплекта перезаключение не переписывает. Поля элемента в
 * процессе портала нет — фильтр только по сделке, как раньше.
 */
export const buildSupplyRpaFilter = (
    portal: Portal,
    dealId: number,
    stages: IBxRpaStage[],
    serviceSmartId: number | null = null,
): { typeId: number; filter: Record<string, unknown> } | null => {
    const typeId = getRpaSupplyTypeId(portal);
    if (!typeId) return null;
    const isBySmart = Boolean(serviceSmartId) && hasRpaSupplyField(portal, 'service_offer_smart');
    const filter: Record<string, unknown> = {
        [getRpaFieldId(portal, typeId, 'rpa_crm_base_deal')]: dealId,
        ...(isBySmart ? { [getRpaFieldId(portal, typeId, 'service_offer_smart')]: serviceSmartId } : {}),
    };
    const closed = stages.filter(stage => stage.isSuccess || stage.isFail);
    if (closed.length) {
        filter.logic = 'and';
        closed.forEach((stage, index) => {
            filter[index] = { '!=stageId': stage.id };
        });
    }
    return { typeId, filter };
};

/**
 * Открытая заявка, которую init-supply обновит; нет ни одной — создаст новую.
 * Открытых несколько (до 01.01.2027 повторный отчёт заводил ещё одну) — берётся
 * последняя: в ней самый свежий состав.
 */
export const pickSupplyRpaId = (items: Array<{ id?: number | string }>): number | null => {
    const ids = items.map(item => Number(item.id)).filter(id => Number.isFinite(id) && id > 0);
    return ids.length ? Math.max(...ids) : null;
};
