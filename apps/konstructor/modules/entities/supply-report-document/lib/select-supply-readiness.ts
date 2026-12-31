import type { RootState } from '@/modules/app/model/store';
import { dealFieldsProgress, requisitesProgress } from '../../contract-document';
import { selectCrmContactsFill, selectCrmContactsLoadState } from '../../crm-contact/model/selectors';
import { selectClientType } from '../../deal';
import { selectSupplyCompanyFields, selectSupplyReportDealFields } from '../model/report-fields.selectors';
import { companyFieldsProgress } from './supply-company-fields.util';
import { buildSupplyReadiness, supplyFormProgress, type SupplyReadinessRow } from './supply-readiness.util';
import { shownSupplyItemsOf } from './supply-report-content';

/**
 * Чек-лист готовности отчёта из состояния приложения. Сохранённый реквизит
 * считается по обязательным полям, несохранённый черновик за выбранный не
 * принимается (как в карточке реквизитов на экране). Контакты берутся из слайса
 * crm-contact теми же селекторами, что и карточка контактов. Каждый вызов строит строки
 * заново: подписчику нужна проверка равенства (`supplyReadinessEqual`).
 */
export const selectSupplyReadiness = (state: RootState): SupplyReadinessRow[] => {
    const current = state.bxrq.current.item;
    const saved = current && current.bx_id > 0 ? current : null;

    return buildSupplyReadiness({
        deal: dealFieldsProgress(state.contractDocument.dealFields, selectSupplyReportDealFields(state)),
        company: companyFieldsProgress(selectSupplyCompanyFields(state)),
        requisites: requisitesProgress(selectClientType(state), saved),
        supply: supplyFormProgress(shownSupplyItemsOf(state), state.supplyReport.files),
        contacts: { loadState: selectCrmContactsLoadState(state), fill: selectCrmContactsFill(state) },
    });
};
