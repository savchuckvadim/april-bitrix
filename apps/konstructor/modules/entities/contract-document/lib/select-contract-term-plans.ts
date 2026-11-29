import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '../../catalog';
import { selectClientType } from '../../deal';
import { toOfferClientType } from '../../offer-document';
import type { RowSet } from '../../row-set';
import type { ContractFormField } from '../model/dto';
import { contractFormMonthsOf } from './contract-quantity-field.util';
import { termProviderOf } from './contract-term-of-state';
import { buildContractTermPlan, type ContractTermPlan } from './contract-term-plan.util';
import { selectContractUnits } from './select-contract-units';

/** План срока договорной единицы: ключ и название единицы, как в карточке договора. */
export interface ContractUnitTermPlan {
    key: string;
    title: string;
    plan: ContractTermPlan | null;
}

export interface ContractTermPlans {
    /** Живой договор: набор строк на экране */
    single: ContractTermPlan | null;
    /** Договоры вариантов; пусто, пока единиц нет */
    units: ContractUnitTermPlan[];
}

/**
 * Планы срока всех договоров экрана. Кэшируется по входам: каталог, наборы,
 * тип клиента, даты, формы и поставщик; пересчёта на каждое действие стора нет.
 */
export const selectContractTermPlans = createSelector(
    [
        (state: RootState) => selectCatalog(state),
        (state: RootState) => state.rowSet.general,
        selectContractUnits,
        (state: RootState) => toOfferClientType(selectClientType(state)),
        (state: RootState) => state.contractDocument.dealFields,
        (state: RootState) => state.contractDocument.contractForm,
        (state: RootState) => state.contractDocument.units,
        (state: RootState) => state.documentProvider.current,
    ],
    (catalog, general, { units }, clientType, dealFields, contractForm, unitStates, provider): ContractTermPlans => {
        const provide = termProviderOf(provider);
        const planOf = (set: RowSet, form: readonly ContractFormField[]) =>
            buildContractTermPlan({
                catalog,
                general: set,
                clientType,
                dealFields,
                formMonths: contractFormMonthsOf(form),
                provider: provide,
            });
        return {
            single: planOf(general, contractForm),
            units: units.map(unit => ({
                key: unit.key,
                title: unit.title,
                plan: planOf(unit.general, unitStates[unit.key]?.contractForm ?? []),
            })),
        };
    },
);
