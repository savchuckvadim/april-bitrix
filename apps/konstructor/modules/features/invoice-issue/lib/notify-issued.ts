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

/** Что осталось после фонового подтверждения сделки, созданной формой счёта. */
export interface CreatedDealSendResult {
    status: string;
    error: string | null;
    /** Сбой — несохранённая сборка (слепок): о ней говорит сама форма счёта */
    isBuildNotSaved: boolean;
    warnings: readonly { field: string; problem: string; fix: string }[];
}

/**
 * Сделку создала форма счёта («Создать сделку и выставить счёт»), а запись в неё
 * закончилась в фоне: сбой или незаписанные поля показываются тостом — у формы
 * нет блока, где их показывает обычное сохранение, и сама форма уже может быть закрыта.
 * Несохранённую сборку тост не называет: форма пишет слепок сама и ждёт его, её
 * сбой менеджер уже видит ошибкой формы, а удачная запись формы закрывает и этот.
 */
export const notifyCreatedDeal = ({ status, error, isBuildNotSaved, warnings }: CreatedDealSendResult): void => {
    if (status === 'error' && error && isBuildNotSaved) return;
    if (status === 'error' && error) {
        toast.error('Сделка создана, запись в неё не закончилась', { duration: 15000, description: error });
        return;
    }
    if (warnings.length === 0) return;
    toast.warning(`Не записано в созданную сделку: ${warnings.length}`, {
        duration: 15000,
        description: warnings.map(warning => `${warning.field}: ${warning.problem}. ${warning.fix}`).join('\n'),
        classNames: { description: 'whitespace-pre-line' },
    });
};

export interface IssueFailedAfterLeave {
    error: string;
    /** Правки уже стали сборкой сделки (слепок записан): уход их не откатил */
    isBuildCommitted: boolean;
}

/**
 * Форму закрыли, пока шла отправка, а итог — отказ: менеджер узнаёт о нём
 * тостом. Правки уже в сделке («Изменить текущий вариант», новый вариант,
 * созданная сделка) — заголовок говорит, что они сохранились.
 */
export const notifyIssueFailedAfterLeave = ({ error, isBuildCommitted }: IssueFailedAfterLeave): void => {
    toast.error(isBuildCommitted ? 'Правки сохранены, счёт не выставлен' : 'Счёт не выставлен', {
        duration: 15000,
        description: error,
    });
};
