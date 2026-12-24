import type { OfferDocumentState } from './OfferDocumentSlice';

interface WithOfferDocument {
    offerDocument: OfferDocumentState;
}

export const selectOfferRecipient = (state: WithOfferDocument) => state.offerDocument.recipient;
export const selectOfferCaseLoading = (state: WithOfferDocument) => state.offerDocument.caseLoading;
export const selectOfferInvoicePeek = (state: WithOfferDocument) => state.offerDocument.invoicePeek;
/** Что из даты и номера счёта не записалось в сделку; null — записалось или писать нечего. */
export const selectOfferInvoiceSaveError = (state: WithOfferDocument): string | null =>
    Object.values(state.offerDocument.invoiceSaveErrors).join(' ') || null;
export const selectOfferGenerate =(state: WithOfferDocument) => state.offerDocument.generate;
export const selectOfferInitialized = (state: WithOfferDocument) => state.offerDocument.initialized;
export const selectOfferPresentation = (state: WithOfferDocument) => state.offerDocument.presentation;
