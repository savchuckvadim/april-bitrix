import { offerPdfApi } from './api/offer-pdf.api';
import { cachedRequest } from './cached-request.util';

/** Картинки для текста КП на время вкладки: один список на все поля */
export const getTextPictures = cachedRequest(() => offerPdfApi.listPictures());
