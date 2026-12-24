import type { OfferPdfGenerateResponse } from '../model/types';

/**
 * Номер счёта, который выдал сервер вместо отправленного. Сервер меняет
 * номер, когда тот уже выдан счётом с другим составом: берёт следующий у
 * нумератора. Дальше номер ведёт applyRenumberedInvoice. Номер тот же или ответ
 * без поля (прежний бэк) — null.
 */
export const renumberedInvoiceNumber = (
    result: Pick<OfferPdfGenerateResponse, 'invoiceNumber'>,
    sentNumber: string | null | undefined,
): string | null => {
    const issued = result.invoiceNumber?.trim();
    return issued && issued !== (sentNumber ?? '').trim() ? issued : null;
};
