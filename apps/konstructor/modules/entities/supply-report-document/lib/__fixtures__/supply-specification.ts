import type { RootState } from '@/modules/app/model/store';
import { contractDocumentActions, contractDocumentReducer } from '../../../contract-document/model/ContractDocumentSlice';
import type { ContractSpecificationItem } from '../../../contract-document/model/dto';

type ContractAction = Parameters<typeof contractDocumentReducer>[1];

/** Состояние после действий с формами договора. */
export const withContractActions = (state: RootState, ...actions: ContractAction[]): RootState => ({
    ...state,
    contractDocument: actions.reduce(contractDocumentReducer, state.contractDocument),
});

/** Спецификация из одной строки «Инфоблоки»: по значению видно, чья она. */
export const specificationWith = (iblocks: string): ContractSpecificationItem[] =>
    [{ code: 'specification_iblocks', name: 'Инфоблоки', value: iblocks }] as unknown as ContractSpecificationItem[];

/** Бэк отдал форму открытой сборки: без неё спецификацию отчёта собирает сам бэк. */
export const withSpecification = (state: RootState, iblocks = 'сборка на экране'): RootState =>
    withContractActions(
        state,
        contractDocumentActions.formLoaded({ contractForm: [], specification: specificationWith(iblocks) }),
    );

/** Экран договора завёл варианту свою форму. */
export const withUnitSpecification = (state: RootState, variantSmartId: number, iblocks: string): RootState =>
    withContractActions(
        state,
        contractDocumentActions.unitFormLoaded({
            key: String(variantSmartId),
            contractForm: [],
            specification: specificationWith(iblocks),
        }),
    );
