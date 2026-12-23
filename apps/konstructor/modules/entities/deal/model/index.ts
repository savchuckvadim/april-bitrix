export { dealReducer } from './DealSlice';
export { updateDealField } from './DealThunk';
export { askSignerFallback, confirmDocumentSigner, ensureDocumentSigner } from './DocumentSignerThunk';
export type { SignerFallbackReason, SignerResult } from './DocumentSignerThunk';
export type { IDealState } from './DealSlice';
export type { UpdateDealFieldPayload } from './DealThunk';
