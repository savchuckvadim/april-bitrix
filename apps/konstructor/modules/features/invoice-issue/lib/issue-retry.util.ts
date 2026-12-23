import type { OfferManager } from '@/modules/entities/document-payload';
import type { InvoiceIssuePlan } from './invoice-issue-plan.util';
import type { OperationSlot } from './operation-id.util';

/**
 * Что запоминает форма после неудачной отправки, чтобы повтор был той же
 * отправкой: план первого нажатия, созданный вариант, дата, номер счёта,
 * менеджер и ключ операции. Повтор живёт, пока отпечаток тела прежний
 * (`fingerprint`): изменилась сборка, наборы или параметры — это уже другая
 * отправка, ключ новый.
 */
export interface IssueRetry {
    /**
     * Менеджер первого нажатия: ответственный сделки, прочитанный между
     * попытками, не меняет тело повтора и ключ операции.
     */
    manager: OfferManager;
    plan: InvoiceIssuePlan;
    /** Сборка подготовлена (вариант создан или слепок записан) и остаётся такой */
    variantCreated: boolean;
    /** Вариант, к которому привязан счёт; null — без варианта */
    variantSmartId: number | null;
    invoiceDate: string;
    /** Номер, с которым ушло первое нажатие: повтор шлёт ровно его */
    invoiceNumber: string;
    /** Отпечаток тела (без ключа операции); пусто — тело ещё не собрано */
    fingerprint: string;
    /** Ключ повтора: сеть, 5xx или 409; после отказа 4xx его нет */
    slot: OperationSlot | null;
}

/** Повтор нужен, пока есть ключ или уже подготовлена сборка: иначе следующее нажатие начинается с нуля. */
export const keepRetry = (retry: IssueRetry): IssueRetry | null =>
    retry.slot || retry.variantCreated ? retry : null;

/** Повтор годится для нового нажатия, только если тело то же. */
export const retryStillApplies = (retry: IssueRetry | null, fingerprint: string): retry is IssueRetry =>
    retry !== null && retry.fingerprint === fingerprint;
