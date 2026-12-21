export interface InvoicesButtonInput {
    /** Портальная настройка «Счета в конструкторе» (konstructor_invoices_enabled). */
    invoicesEnabled: boolean;
    /** Сделка из placement; null — конструктор открыт без сделки (работа из компании). */
    dealId: number | null;
}

/** Кнопка «Счета» в шапке: настройка включена и открыта сделка, счетам не к чему привязаться без неё. */
export const isInvoicesButtonVisible = ({ invoicesEnabled, dealId }: InvoicesButtonInput): boolean =>
    invoicesEnabled && dealId !== null;
