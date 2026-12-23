export { dealReducer } from './DealSlice';
export { DEAL_FIELD_NOT_FOUND, updateDealField } from './DealThunk';
export { askSignerFallback, confirmDocumentSigner, ensureDocumentSigner } from './DocumentSignerThunk';
export type { SignerFallbackReason, SignerResult } from './DocumentSignerThunk';
export type { IDealState } from './DealSlice';
export type { UpdateDealFieldPayload } from './DealThunk';
