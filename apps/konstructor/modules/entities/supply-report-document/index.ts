export * from './model/dto';
export * from './model/types';
export { supplyReportActions, supplyReportReducer, type SupplyReportState } from './model/SupplyReportSlice';
export * from './model/selectors';
export { selectSupplyCompanyFields, selectSupplyReportDealFields } from './model/report-fields.selectors';
export { selectHandoverReportFile, selectIsLightHandover } from './model/light-handover.selectors';
export {
    fetchSupplyForm,
    findSupplyRpa,
    chooseSupplyReportFormat,
    generateSupplyReport,
    initSupplyReport,
    restoreSupplyReportFormat,
    SUPPLY_REPORT_NO_CONTENT,
} from './model/SupplyReportThunk';
// слушатели оболочки берут их прямым путём из model/SupplyFieldThunk
export { pickSupplyOption, saveSupplyField, setSupplyValue } from './model/SupplyFieldThunk';
export { pickSupplyFile, refreshSupplyFileLinks, saveSupplyFile } from './model/SupplyFileThunk';
export { supplyDealFieldsOf } from './lib/supply-sources.util';
export { supplyFileHref, supplyFileNameOf, supplyFileOfItem } from './lib/supply-file-value.util';
export { splitSupplyStores } from './lib/supply-field-store.util';
export {
    buildInitSupplyRequest,
    buildSupplyFormRequest,
    buildSupplyReportGenerateRequest,
    supplyFilesOf,
} from './lib/build-supply-report-request';
export { supplyFormScope } from './lib/supply-report-content';
export { supplyReportBlocker, supplyReportValidationErrors } from './lib/supply-report-checks';
export { selectReportVariantsNote } from './lib/supply-variants-note';
export { openSpecificationFormOf, selectOpenSpecificationUnit } from './lib/supply-specification';
export { configuredSupplyItems } from './lib/supply-report-fields.util';
export type { SupplyCompanyField } from './lib/supply-company-fields.util';
export {
    groupSupplyItems,
    missingSupplyFields,
    selectItemToValue,
    selectValueOf,
    supplyItemLabel,
    textValueOf,
    visibleSupplyItems,
    withSelectDefaults,
    type SupplyFormBlock,
} from './lib/supply-form.util';
export {
    SUPPLY_REPORT_FORMAT_OPTIONS,
    SUPPLY_REPORT_FORMAT_TITLE,
    parseSupplyReportFormat,
    supplyReportFormatNote,
    supplyReportLinkLabel,
} from './lib/supply-report-format.util';
export { supplyFieldPlaceholder } from './lib/supply-number-defaults.util';
export { buildPbxEntityItems, buildPresentPbxEntityItems, type PbxEntityItem } from './lib/pbx-entity-items.util';
export { buildSupplyRpaFilter, pickSupplyRpaId } from './lib/supply-rpa.util';
export { fileToBase64, toReportContact, toRpaContact, type ReportContact } from './lib/supply-contacts.util';
export {
    buildSupplyReadiness,
    supplyFormProgress,
    supplyReadinessEqual,
    type ContactsReadinessInput,
    type SupplyReadinessId,
    type SupplyReadinessRow,
} from './lib/supply-readiness.util';
export { selectSupplyReadiness } from './lib/select-supply-readiness';
