import type { RootState } from '@/modules/app/model/store';
import { SUPPLY_REPORT_DEAL_FIELDS, dealFieldsProgress, requisitesProgress } from '../../contract-document';
import { selectCrmContactsFill, selectCrmContactsLoadState } from '../../crm-contact/model/selectors';
import { selectClientType } from '../../deal';
import { supplyFormScope } from './build-supply-report-request';
import { visibleSupplyItems } from './supply-form.util';
import { buildSupplyReadiness, supplyFormProgress, type SupplyReadinessRow } from './supply-readiness.util';

/**
 * Чек-лист готовности отчёта из состояния приложения. Сохранённый реквизит
 * считается по обязательным полям, несохранённый черновик за выбранный не
 * принимается (как в карточке реквизитов на экране). Контакты берутся из слайса
 * crm-contact теми же селекторами, что и карточка контактов. Каждый вызов строит строки
 * заново: подписчику нужна проверка равенства (`supplyReadinessEqual`).
 */
export const selectSupplyReadiness = (state: RootState): SupplyReadinessRow[] => {
    const scope = supplyFormScope(state);
    const visible = scope ? visibleSupplyItems(state.supplyReport.items, scope) : [];
    const current = state.bxrq.current.item;
    const saved = current && current.bx_id > 0 ? current : null;

    return buildSupplyReadiness({
        deal: dealFieldsProgress(state.contractDocument.dealFields, SUPPLY_REPORT_DEAL_FIELDS),
        requisites: requisitesProgress(selectClientType(state), saved),
        supply: supplyFormProgress(visible, state.supplyReport.files),
        contacts: { loadState: selectCrmContactsLoadState(state), fill: selectCrmContactsFill(state) },
    });
};
