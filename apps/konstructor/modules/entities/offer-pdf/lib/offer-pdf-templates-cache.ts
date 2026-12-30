import { offerPdfApi } from './api/offer-pdf.api';
import { cachedRequest } from './cached-request.util';

/** Список стилей на время вкладки: нужен и экрану КП, и витрине стилей */
export const getOfferPdfTemplates = cachedRequest(() => offerPdfApi.listTemplates());
