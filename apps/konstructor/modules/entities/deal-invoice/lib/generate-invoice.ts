import type { InvoiceGenerateRequest, InvoiceGenerateResponse } from '../model';
import { DealInvoiceHelper } from './api/deal-invoice-helper';

const helper = new DealInvoiceHelper();

/**
 * Выдать счёт без КП. Единственная точка, через которую фичи зовут ручку:
 * api-пакет остаётся внутри helper слайса.
 */
export const generateDealInvoice = (request: InvoiceGenerateRequest): Promise<InvoiceGenerateResponse> =>
    helper.generate(request);
