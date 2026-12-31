import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '@/modules/entities/catalog';
import { selectDealProductRows } from '@/modules/entities/offer-document';
import { isPortalFieldMultiple } from '@/modules/entities/portal';
import { findMainRow, type KRow } from '@/modules/entities/row-set';
import { buildServiceOfferTitle, selectServiceTarget } from '@/modules/entities/service-offer';
import { buildDealSendRequest, type DealSendRequest } from '../lib/build-deal-send.util';

/** Адрес и ключ попытки: всё остальное тело запроса берёт из состояния. */
export interface DealSendRequestOptions {
    dealId: number | null;
    requestKey: string | null;
}

/** Тело POST deal-send из состояния: поля, товарные строки, адрес записи. */
export const dealSendRequestOf = (
    state: RootState,
    mainRow: KRow,
    { dealId, requestKey }: DealSendRequestOptions,
): DealSendRequest => {
    const { domain, bitrix } = state.app;
    const serviceTarget = selectServiceTarget(state);
    return buildDealSendRequest({
        domain,
        dealId,
        userId: Number(bitrix.user?.ID) || null,
        companyId: Number(bitrix.company?.ID) || null,
        dealName: bitrix.deal?.TITLE || bitrix.company?.TITLE || 'Сделка из конструктора',
        requestKey,
        catalog: selectCatalog(state),
        general: state.rowSet.general,
        mainRow,
        // поля сделки идут от живого состояния; строки собраны по всем участникам,
        // когда варианты продаются вместе
        productRows: selectDealProductRows(state).rows,
        providerName: state.documentProvider.current?.name ?? null,
        serviceDepartment: Boolean(state.rowSet.context.serviceDepartment),
        // НПА: законодательство региона клиента; в множественное поле — всех регионов состава
        clientRegionCode: state.rowSet.context.regionCode,
        npaMultiple: isPortalFieldMultiple(state.portal.current, 'npa', serviceTarget ? 'service_offer' : 'deal'),
        // сервисный отдел, «следующий период» → элемент смарта service_offer
        target: serviceTarget
            ? { ...serviceTarget, title: buildServiceOfferTitle(selectCatalog(state), mainRow) }
            : undefined,
    });
};

/**
 * Отпечаток того, что deal-send ПИШЕТ в сделку (или в элемент смарта
 * сервисного отдела) — узкое правило шага перед документом. Входит ровно то,
 * что бэк записывает:
 *  · `fields` — complect_name, contract_type, abonement_time, supply,
 *    quantity_for_kp, consalting, document_provider; у смарта сервисного
 *    отдела ещё инфоблоки (npa, la, c, sp, er, per, erinpac, lt, plt, ltinpac,
 *    free_blocks, consalting, star);
 *  · `productRows` — товарные строки (всех участников, когда варианты
 *    продаются вместе);
 *  · `supplyCode` и `contractKind` — по ним бэк подставляет тексты поставки
 *    (supply_for_contract, logins_quantity, contract_supply_prop_q…);
 *  · `companyId` (COMPANY_ID сделки), `userId` (ответственный элемента смарта),
 *    `target`, `dealId`.
 * Не входят: ключ попытки, название и OPENED (только при создании сделки),
 * номер элемента смарта (созданный этой отправкой повторной записи не требует).
 * Шаблон КП, стиль PDF, реквизит, черновики документов в сделку deal-send не
 * пишет — их пишет слепок, который документ сохраняет сам. Собрать тело
 * нельзя (нет главной строки, сбой сборщика) — null.
 */
export const dealWritePrintOf = (state: RootState, dealId: number | null = state.app.dealId): string | null => {
    const mainRow = findMainRow(state.rowSet.general);
    if (!state.app.domain || !mainRow) return null;
    try {
        const request = dealSendRequestOf(state, mainRow, { dealId, requestKey: null });
        return JSON.stringify({
            dealId: request.dealId,
            companyId: request.companyId,
            userId: request.userId,
            supplyCode: request.supplyCode,
            contractKind: request.contractKind ?? null,
            fields: request.fields,
            productRows: request.productRows,
            target: request.target ? { ...request.target, smartId: null } : null,
        });
    } catch {
        return null;
    }
};
