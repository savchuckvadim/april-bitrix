// Доменные типы журнала выданных счетов конструктора (раздел «Счета 1С»).
// UI и хуки импортируют только отсюда; сгенерированные DTO — только здесь.
import type {
    AdminInvoiceDealDto,
    AdminInvoiceDealListDto,
    AdminInvoicesListByDealParams,
    OnecInvoiceDto,
    OnecInvoiceDtoSetKind,
    OnecInvoiceDtoStatus,
} from '@workspace/nest-admin-api';
import { OnecInvoiceDtoStatus as ONEC_INVOICE_STATUS } from '@workspace/nest-admin-api';

/** Запрос страницы журнала по сделкам. */
export type OnecInvoicesQuery = AdminInvoicesListByDealParams;
/** issued — не оплачен, partial — частично, paid — оплачен, cancelled — отменён. */
export type OnecInvoiceStatus = OnecInvoiceDtoStatus;
/** general — общий набор, alternative — набор для сравнения. */
export type OnecInvoiceSetKind = OnecInvoiceDtoSetKind;

export { ONEC_INVOICE_STATUS };

/** Версия выданного счёта. */
export type OnecInvoice = OnecInvoiceDto;
/** Сделка с её счетами и итогами. */
export type OnecInvoiceDeal = AdminInvoiceDealDto;
/** Страница журнала: сделки, свежие первыми. */
export type OnecInvoiceDealPage = AdminInvoiceDealListDto;

/** Фильтры журнала в том виде, в каком их держит форма. */
export interface OnecInvoicesFilter {
    status?: OnecInvoiceStatus;
    number?: string;
    inn?: string;
    /** Номер сделки строкой поля ввода; в запрос уходит целым числом. */
    dealId?: string;
    clientType?: string;
    /** Выданы с этой даты, yyyy-MM-dd. */
    from?: string;
    /** Выданы по эту дату включительно, yyyy-MM-dd. */
    to?: string;
}
