export * from './model/types';
export { offerDocumentActions, offerDocumentReducer, type OfferDocumentState } from './model/OfferDocumentSlice';
export * from './model/selectors';
export { declineRecipientCase, generateOfferDocument, initOfferDocument } from './model/OfferDocumentThunk';
export { ensureDocumentManager } from './model/DocumentManagerThunk';
export { loadPresentationDeals } from './model/PresentationDealsThunk';
export {
    adoptIssuedInvoiceNumber,
    applyRenumberedInvoice,
    peekInvoiceNumber,
    providerChangedError,
    saveIssuedInvoiceDate,
    saveOfferInvoiceField,
    setOfferInvoiceNumber,
    takeInvoiceNumber,
    type InvoiceTaken,
} from './model/InvoiceNumberThunk';
export {
    buildOfferGenerateRequest,
    buildOfferMultiGenerateRequest,
    offerBlocker,
    offerGenerateBlocker,
    offerRequestBlocker,
    offerWordGenerateBlocker,
    offerVariantsFields,
    type OfferMultiGenerateRequest,
    type OfferWordRequest,
    type OfferBlockerFormat,
    type OfferVariantsFields,
} from './lib/build-offer-request';
export { offerLetterFields, selectOfferWithLetter } from './lib/offer-letter';
export { alternativeComplectsFields, withAlternativeComplects } from './lib/offer-alternative-complects';
export { selectComparisonPair, type ComparisonPair, type ComparisonPairKind } from './lib/select-comparison-pair';
export {
    buildVariantsPayload,
    type SkippedVariant,
    type SkippedVariantReason,
    type VariantsPayload,
} from './lib/build-variants-payload';
export { selectModeVariantsPayload, selectOfferVariantsPayload } from './lib/select-variants-payload';
export { buildDealProductRows, type DealProductRowsInput, type DealProductRowsResult } from './lib/build-deal-product-rows';
export { dealProductRowsBlocker, selectDealProductRows } from './lib/select-deal-product-rows';
export { skippedVariantsBlocker } from './lib/skipped-variants-blocker';
export { managerFromBxUser, selectDocumentManager } from './lib/manager.util';
export { CLIENT_TYPE_REQUIRED_BLOCKER, clientTypeBlocker, toOfferClientType } from './lib/client-type.util';
export {
    selectDealInvoiceDate,
    selectDealInvoiceNumber,
    selectDealInvoiceNumberForProvider,
    selectHasComparisonSets,
    selectInvoiceRequested,
    selectOfferInvoice,
    selectOfferRequestInvoice,
} from './lib/select-invoice';
export { isNumberOfProvider, numberForProvider } from './lib/invoice-number-owner.util';
export {
    INVOICE_INN_INVALID_BLOCKER,
    INVOICE_INN_NOTICE,
    INVOICE_INN_REQUIRED_BLOCKER,
    invoiceInnBlocker,
    invoiceInnProblem,
    isRequisitesBlocker,
    selectInvoiceInnMissing,
    selectInvoiceInnProblem,
    selectInvoiceInnProblemIgnoringPermission,
    type InvoiceInnProblem,
} from './lib/invoice-inn.util';
export { initialRecipientInn, nextRecipientInn, type RecipientInnInput } from './lib/recipient-inn.util';
export { invoiceNumberHint } from './lib/invoice-number.util';
export { visibleInvoiceAnswers } from './lib/invoice-request.util';
export { selectOfferSalesFlowFields } from './lib/select-sales-flow';
export {
    PRESENTATION_REQUIRED_BLOCKER,
    isPresentationAnswered,
    isPresentationQuestionVisible,
    presentationBlocker,
    presentationRequestFields,
    selectedPresentation,
} from './lib/presentation-choice.util';
export { formatPresentationDate, presentationLabel } from './lib/presentation-deals.util';
export { resolveInvoiceDefaults, resolveRecipientDefaults, toInputDate } from './lib/document-defaults.util';
