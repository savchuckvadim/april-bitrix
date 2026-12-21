import type { DealInvoiceAction } from '../model';

export interface InvoiceActionMessages {
    /** Тост после ответа сервера «принято». */
    ok: string;
    /** Заголовок тоста при отказе; текст причины приходит с сервера. */
    fail: string;
}

/** Тексты результата действия над счётом. */
export const invoiceActionMessages = (
    action: DealInvoiceAction,
    number: string,
): InvoiceActionMessages => {
    switch (action) {
        case 'cancel':
            return { ok: `Счёт ${number} аннулирован`, fail: 'Не удалось аннулировать счёт' };
        case 'restore':
            return { ok: `Счёт ${number} возвращён в работу`, fail: 'Не удалось вернуть счёт в работу' };
        case 'remove':
            return { ok: `Счёт ${number} удалён`, fail: 'Не удалось удалить счёт' };
    }
};
