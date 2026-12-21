import type { OfferRecipient } from '@/modules/entities/document-payload';

export interface InvoiceRecipientInput {
    /** Получатель с экрана КП, если менеджер его там уже открывал; иначе null */
    stored: OfferRecipient | null;
    /** Получатель по умолчанию из сделки и компании */
    defaults: OfferRecipient;
    /** ИНН текущего реквизита клиента */
    requisiteInn: string | null;
}

/**
 * Получатель счёта. Источник: данные экрана КП, пока они есть, иначе умолчания
 * из сделки и компании (запросов для этого не делается). ИНН всегда из текущего
 * реквизита: по нему счёт требует плательщика с верным ИНН.
 */
export const invoiceRecipient = ({ stored, defaults, requisiteInn }: InvoiceRecipientInput): OfferRecipient => {
    const base = stored ?? defaults;
    return { ...base, inn: requisiteInn?.trim() || base.inn };
};
