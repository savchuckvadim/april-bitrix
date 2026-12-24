import { toast } from 'sonner';
import type { InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';
import { attentionWarnings, issuedFileLinks, issuedNumbersText, warningsText } from './issued-result.util';

/**
 * Счёт выставлен: тост об успехе (со ссылкой на файл, если экран формы уже закрыт)
 * и, если сервер что-то заметил, список замечаний.
 */
export const notifyIssued = (response: InvoiceGenerateResponse, withLink = false): void => {
    const numbers = issuedNumbersText(response);
    const link = withLink ? issuedFileLinks(response)[0] : undefined;
    toast.success(numbers ? `Счёт № ${numbers} выставлен` : 'Счёт выставлен', {
        ...(link ? { duration: 15000, action: { label: 'Открыть счёт', onClick: () => window.open(link.url, '_blank') } } : {}),
    });
    const warnings = attentionWarnings(response.warnings);
    if (warnings.length === 0) return;
    toast.warning('Обратите внимание', {
        duration: 15000,
        description: warningsText(warnings),
        classNames: { description: 'whitespace-pre-line' },
    });
};

/** Счёт выдан, а его номер до сделки не дошёл: форма счёта и роботы увидят прежний. */
export const notifyNumberNotSaved = (response: InvoiceGenerateResponse): void => {
    toast.warning('Номер счёта не записался в сделку', {
        duration: 15000,
        description: `Счёт выставлен. Впишите в поле сделки номер ${response.invoiceNumber?.trim() ?? ''}.`,
    });
};
