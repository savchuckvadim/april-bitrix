import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '../../catalog';
import { selectClientType } from '../../deal';
import { toOfferClientType } from '../../offer-document';
import type { Provider } from '../../provider';
import type { RowSet } from '../../row-set';
import type { ContractFormField } from '../model/dto';
import { contractFormMonthsOf } from './contract-quantity-field.util';
import {
    buildContractTermPlan,
    type ContractTermPlan,
    type ContractTermProvider,
} from './contract-term-plan.util';

/** Поставщик для плана срока: название и НДС; не выбран — null. */
export const termProviderOf = (provider: Provider | null): ContractTermProvider | null =>
    provider ? { name: provider.name, withTax: provider.withTax } : null;

/**
 * План срока и сумм договора по набору строк и форме договора: каталог, тип
 * клиента, даты договора и поставщик берутся из состояния. Запросы договора и
 * окно подтверждения считают срок одним и тем же вызовом.
 */
export const contractTermPlanOf = (
    state: RootState,
    general: RowSet,
    contractForm: readonly ContractFormField[],
): ContractTermPlan | null =>
    buildContractTermPlan({
        catalog: selectCatalog(state),
        general,
        clientType: toOfferClientType(selectClientType(state)),
        dealFields: state.contractDocument.dealFields,
        formMonths: contractFormMonthsOf(contractForm),
        provider: termProviderOf(state.documentProvider.current),
    });

/** Срок живого договора в месяцах для запроса; определить нельзя — null. */
export const contractMonthsOf = (state: RootState): number | null =>
    contractTermPlanOf(state, state.rowSet.general, state.contractDocument.contractForm)?.months ?? null;
