const pad = (value: number): string => String(value).padStart(2, '0');

/** Дата для поля счёта (`ГГГГ-ММ-ДД`) по местному времени менеджера. */
export const toInvoiceDate = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
