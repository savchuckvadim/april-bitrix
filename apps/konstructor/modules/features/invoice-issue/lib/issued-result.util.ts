import type { InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';

export interface IssuedFileLink {
    key: string;
    number: string;
    url: string;
}

/** Ссылки на файлы выданных счетов: файл на Диске Битрикса, а без него наш сервер. */
export const issuedFileLinks = (response: Pick<InvoiceGenerateResponse, 'invoices'>): IssuedFileLink[] =>
    response.invoices.map((invoice, index) => ({
        key: `${invoice.id ?? 'new'}-${index}`,
        number: invoice.number,
        url: invoice.bitrixLink ?? invoice.link,
    }));

/**
 * Счёт выдан, но сделке и журналу достался не весь результат: файл не лёг на
 * Диск или запись в журнал не удалась (у счёта нет id). Экран остаётся открытым:
 * менеджер должен увидеть ссылки на файлы, а не уйти и потерять их.
 */
export const needsManualCheck = (response: Pick<InvoiceGenerateResponse, 'savedToDeal' | 'invoices'>): boolean =>
    !response.savedToDeal || response.invoices.some(invoice => invoice.id === null);

/** Объяснение для экрана, когда результат неполный. */
export const manualCheckText = (response: Pick<InvoiceGenerateResponse, 'savedToDeal' | 'invoices'>): string => {
    const reasons = [
        ...(response.savedToDeal ? [] : ['файл не записался на Диск Битрикса, в сделке ссылка на наш сервер']),
        ...(response.invoices.some(invoice => invoice.id === null)
            ? ['счёт не попал в журнал, его не будет на вкладке «Счета»']
            : []),
    ];
    return `Счёт выставлен, но не всё записалось: ${reasons.join('; ')}. Файлы доступны по ссылкам ниже.`;
};

/** Номера выданных счетов: общий номер ответа, а без него номера по наборам. */
export const issuedNumbersText = (response: Pick<InvoiceGenerateResponse, 'invoiceNumber' | 'invoices'>): string =>
    response.invoiceNumber ?? [...new Set(response.invoices.map(invoice => invoice.number))].join(', ');

/** Так сервер сообщает, что пустой номер присвоил нумератор поставщика. */
const NUMBER_ASSIGNED_PREFIX = 'Номер счёта не указан: взят следующий номер нумератора';

/**
 * Замечания, на которые менеджеру надо обратить внимание. Номер от нумератора —
 * обычный случай, его уже называет тост об успехе; запасной номер без
 * настроенного нумератора остаётся предупреждением.
 */
export const attentionWarnings = (warnings: readonly string[]): string[] =>
    warnings.filter(warning => !warning.startsWith(NUMBER_ASSIGNED_PREFIX));

/** Замечания сервера списком строк для тоста. */
export const warningsText = (warnings: readonly string[]): string => warnings.map(item => `• ${item}`).join('\n');
