export * from './model/dto';
export * from './model/types';
export {
    contractDocumentActions,
    contractDocumentReducer,
    type ContractDocumentState,
} from './model/ContractDocumentSlice';
export * from './model/selectors';
export {
    fetchContractForm,
    generateContract,
    generateContractUnit,
    generateContractUnits,
    initContractDocument,
    initDealDocumentFields,
    saveContractDealField,
} from './model/ContractDocumentThunk';
export {
    buildContractGenerateRequest,
    buildSpecificationFormRequest,
    contractRequestBlocker,
} from './lib/build-contract-request';
export {
    SINGLE_CONTRACT_NOTE,
    type ContractUnit,
    type ContractUnitSummary,
} from './lib/contract-units';
export { contractGenerateBlocker, selectContractUnits } from './lib/select-contract-units';
export {
    selectContractTermPlans,
    type ContractTermPlans,
    type ContractUnitTermPlan,
} from './lib/select-contract-term-plans';
export {
    buildContractTermPlan,
    type ContractTermPlan,
    type ContractTermPlanInput,
    type ContractTermProvider,
    type ContractTermVariant,
} from './lib/contract-term-plan.util';
export { contractSumsOf, type ContractSums } from './lib/contract-sums.util';
export {
    MAX_CONTRACT_MONTHS,
    monthsBetweenDates,
    parseMonthsInput,
    resolveContractTerm,
    type ContractDatesProblem,
    type ContractDatesTerm,
    type ContractTerm,
    type ContractTermSource,
} from './lib/contract-months.util';
export { CONTRACT_QUANTITY_FIELD_CODE } from './lib/contract-quantity-field.util';
export { buildContractLt } from './lib/contract-lt.util';
export { buildDealFieldRows, type DealFieldRowLayout } from './lib/deal-field-rows.util';
export { buildDocRegions } from './lib/doc-regions.util';
export {
    dealFieldsProgress,
    missingDealFields,
    missingRequisites,
    requisitesProgress,
    toBitrixDate,
    type FillProgress,
} from './lib/contract-validation';
export { emptyContractBxRq, toContractBxRq } from './lib/to-contract-bx-rq.util';
