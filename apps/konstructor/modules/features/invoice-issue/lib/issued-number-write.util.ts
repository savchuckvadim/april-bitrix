import type { InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';

/** Так сервер сообщает о сбое записи: «Номер № 112-552 не записан в поле сделки: поля нет на портале». */
const NOT_WRITTEN_MARK = 'не записан в поле сделки';

/**
 * Номер счёта уже лежит в поле сделки. Сервер пишет туда только номер, который
 * назначил сам, и только когда счёт записан в сделку. `savedToDeal: false`
 * значит, что Диск принял не все файлы или сделка недоступна совсем. По ответу
 * эти случаи не различить, поэтому номер считается незаписанным: повторная
 * запись того же значения сделке не вредит.
 */
export const isNumberWrittenByServer = (
    response: Pick<InvoiceGenerateResponse, 'invoiceNumber' | 'savedToDeal' | 'warnings'>,
    sentNumber: string,
): boolean =>
    (response.invoiceNumber ?? '').trim() !== sentNumber.trim() &&
    response.savedToDeal &&
    !response.warnings.some(warning => warning.includes(NOT_WRITTEN_MARK));
