import type { Catalog } from '@/modules/entities/catalog';
import type { InvoiceFileFormat, InvoiceGenerateRequest } from '@/modules/entities/deal-invoice';
import {
    buildOfferPayload,
    type OfferClientType,
    type OfferManager,
    type OfferRecipient,
} from '@/modules/entities/document-payload';
import type { RowSet } from '@/modules/entities/row-set';
import type { OfferSalesFlowFields } from '@/modules/entities/offer-document';
import { chosenAlternativeIndexes, type SetsChoice } from './invoice-sets-choice.util';

/** Бэк принимает не больше стольких счетов к аннулированию за раз. */
export const MAX_CANCEL_INVOICES = 20;

export interface InvoiceRequestInput {
    domain: string;
    dealId: number;
    companyId: number;
    /** Сотрудник Битрикса, который выставляет счёт: сервер сверяет его с сессией */
    requesterUserId: string;
    providerId: number;
    clientType: OfferClientType;
    catalog: Catalog;
    general: RowSet;
    alternative: RowSet[];
    choice: SetsChoice;
    recipient: OfferRecipient;
    manager: OfferManager;
    format: InvoiceFileFormat;
    /** Печать и подписи: действует только на PDF */
    withStamps: boolean;
    /** Пустой номер сервер берёт у нумератора поставщика */
    invoiceNumber: string;
    invoiceDate: string;
    /** Вариант, к которому привязан счёт; null — без варианта */
    variantSmartId: number | null;
    /** Поток продаж: `salesFlow` по отделу и `presentation`, как у КП */
    flowFields: OfferSalesFlowFields;
    cancelInvoiceIds: readonly string[];
    operationId: string;
}

/**
 * Тело запроса «Выставить счёт» из собранной сделки. Содержание берётся тем же
 * адаптером, что и у КП (buildOfferPayload): строки, поставка, договор, наполнение.
 * В запросе всегда полная сборка: флаг `needManyInvoices` стоит, когда отмечен хоть
 * один набор для сравнения, а `alternativeIndexes` называет отмеченные по номерам
 * сборки (с нуля), поэтому номера наборов в журнале остаются исходными.
 * Нечего печатать (нет главной строки, договора или поставки главной строки) — null.
 */
export const buildInvoiceGenerateRequest = (input: InvoiceRequestInput): InvoiceGenerateRequest | null => {
    const indexes = chosenAlternativeIndexes(input.choice, input.alternative);
    const payload = buildOfferPayload({
        domain: input.domain,
        dealId: input.dealId,
        companyId: input.companyId,
        userId: Number(input.requesterUserId) || 0,
        providerId: input.providerId,
        templateId: '',
        clientType: input.clientType,
        catalog: input.catalog,
        general: input.general,
        alternative: input.alternative,
        recipient: input.recipient,
        manager: input.manager,
        invoice: {
            needGeneralInvoice: input.choice.includeGeneral,
            needManyInvoices: indexes.length > 0,
            isByPresentationInvoices: false,
            invoiceDate: input.invoiceDate,
            invoiceNumber: input.invoiceNumber.trim(),
        },
    });
    if (!payload) return null;

    const cancelInvoiceIds = input.cancelInvoiceIds.slice(0, MAX_CANCEL_INVOICES);
    return {
        domain: input.domain,
        operationId: input.operationId,
        dealId: input.dealId,
        companyId: input.companyId,
        requesterUserId: input.requesterUserId,
        format: input.format,
        ...(input.format === 'pdf' ? { withStamps: input.withStamps } : {}),
        ...(input.variantSmartId !== null ? { variantSmartId: input.variantSmartId } : {}),
        providerId: input.providerId,
        clientType: payload.clientType,
        supply: payload.supply,
        recipient: payload.recipient,
        contractType: payload.contractType,
        contract: payload.contract,
        sets: payload.sets,
        invoice: {
            needGeneralInvoice: payload.invoice.needGeneralInvoice,
            needManyInvoices: payload.invoice.needManyInvoices,
            invoiceDate: payload.invoice.invoiceDate,
            invoiceNumber: payload.invoice.invoiceNumber,
        },
        manager: payload.manager,
        complect: payload.complect,
        ...(cancelInvoiceIds.length ? { cancelInvoiceIds } : {}),
        ...(indexes.length ? { alternativeIndexes: indexes } : {}),
        ...input.flowFields,
    };
};
