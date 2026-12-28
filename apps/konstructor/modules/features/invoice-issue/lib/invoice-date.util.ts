const pad = (value: number): string => String(value).padStart(2, '0');

/** Дней на оплату, когда срока в сделке нет. */
export const DEFAULT_PAY_DAYS = 5;

/** Дата для поля счёта (`ГГГГ-ММ-ДД`) по местному времени менеджера. */
export const toInvoiceDate = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/**
 * Срок оплаты при открытии формы: дата из сделки, если она ещё не прошла, иначе
 * сегодня плюс DEFAULT_PAY_DAYS. Менеджер меняет его в поле «Оплатить счёт до».
 */
export const initialPayDate = (dealDate: string, now: Date): string =>
    dealDate && dealDate >= toInvoiceDate(now)
        ? dealDate
        : toInvoiceDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + DEFAULT_PAY_DAYS));
