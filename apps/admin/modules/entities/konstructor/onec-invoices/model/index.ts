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

/** Сырые ответы бэка: читает только хелпер и нормализатор. */
export type OnecInvoiceRaw = OnecInvoiceDto;
export type OnecInvoiceDealRaw = AdminInvoiceDealDto;
export type OnecInvoiceDealPageRaw = AdminInvoiceDealListDto;

/** Запрос страницы журнала по сделкам. */
export type OnecInvoicesQuery = AdminInvoicesListByDealParams;
/** issued — не оплачен, partial — частично, paid — оплачен, cancelled — отменён. */
export type OnecInvoiceStatus = OnecInvoiceDtoStatus;
/** general — общий набор, alternative — набор для сравнения. */
export type OnecInvoiceSetKind = OnecInvoiceDtoSetKind;

export { ONEC_INVOICE_STATUS };

/**
 * Поля, которые бэк описал как `string | null` / `number | null` без явного
 * типа в Swagger: orval сгенерировал для них `{ [key: string]: unknown } | null`.
 * Нормализатор (`lib/onec-invoice-normalize.util.ts`) приводит их к настоящим
 * типам без слепых кастов.
 */
type InvoiceLooseKey =
    | 'variantSmartId'
    | 'providerName'
    | 'providerInn'
    | 'clientInn'
    | 'clientName'
    | 'clientType'
    | 'setIndex'
    | 'complectTitle'
    | 'contractType'
    | 'supplyTitle'
    | 'fileUrl'
    | 'paidAt'
    | 'paidSum';

/** Версия выданного счёта. */
export interface OnecInvoice extends Omit<OnecInvoiceRaw, InvoiceLooseKey> {
    variantSmartId: number | null;
    providerName: string | null;
    providerInn: string | null;
    clientInn: string | null;
    clientName: string | null;
    clientType: string | null;
    setIndex: number | null;
    complectTitle: string | null;
    contractType: string | null;
    supplyTitle: string | null;
    fileUrl: string | null;
    /** Дата последней оплаты, yyyy-MM-dd. */
    paidAt: string | null;
    paidSum: number | null;
}

type DealLooseKey = 'clientName' | 'clientInn' | 'clientType' | 'providerName';

/** Сделка с её счетами и итогами. */
export interface OnecInvoiceDeal extends Omit<OnecInvoiceDealRaw, DealLooseKey | 'invoices'> {
    clientName: string | null;
    clientInn: string | null;
    clientType: string | null;
    providerName: string | null;
    invoices: OnecInvoice[];
}

/** Страница журнала: сделки, свежие первыми. */
export interface OnecInvoiceDealPage extends Omit<OnecInvoiceDealPageRaw, 'items'> {
    items: OnecInvoiceDeal[];
}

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
