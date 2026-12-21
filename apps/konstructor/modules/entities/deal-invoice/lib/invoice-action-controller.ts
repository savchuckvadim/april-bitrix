import { requestErrorStatus, requestErrorText } from '@/modules/shared/lib/request-error.util';
import type { DealInvoice, DealInvoiceAction, DealInvoiceActionRequest } from '../model';
import type { DealInvoiceHelper } from './api/deal-invoice-helper';
import { invoiceActionMessages } from './invoice-action-messages.util';
import { hasSiblingVersions } from './invoice-version.util';

/** Ответы сервера, после которых строка могла устареть: счёт не найден или его состояние изменилось. */
const STALE_STATUSES: readonly number[] = [404, 409];

export interface InvoiceActionDeps {
    api: Pick<DealInvoiceHelper, 'cancel' | 'restore' | 'remove'>;
    /** Кто и в какой сделке действует; читается на каждое действие, поэтому свежий. */
    getRequest: () => DealInvoiceActionRequest;
    /** Нынешний список: по нему видно, остались ли у номера другие версии. */
    getItems: () => readonly DealInvoice[];
    onUpdated: (invoice: DealInvoice) => void;
    onRemoved: (id: string) => void;
    /** Перечитать список (один запрос). */
    reload: () => Promise<void>;
    notify: {
        success: (text: string) => void;
        /** Предупреждение после принятого действия (например, о живой ссылке на оплату). */
        warning: (text: string) => void;
        error: (title: string, description: string) => void;
    };
    /** Набор счетов, над которыми идут действия, изменился. */
    onBusyChange: (busyIds: ReadonlySet<string>) => void;
}

export interface InvoiceActionController {
    /** Выполнить действие; `true`, когда сервер его принял. Повторное действие над занятым счётом не уходит. */
    run: (action: DealInvoiceAction, invoice: DealInvoice) => Promise<boolean>;
}

/**
 * Действия над счетом без React. Занятость ведётся набором id: два действия
 * подряд по разным счетам не сбрасывают занятость друг друга, повторный клик
 * по занятому счёту запроса не шлёт.
 *
 * После удаления: если у номера остались другие версии, список перечитывается
 * (бэк в той же транзакции снимает «заменён» с предыдущей версии). После отказа
 * 404 или 409 список тоже перечитывается: строка должна показать нынешнее
 * состояние счёта (например, его успели оплатить в 1С).
 */
export const createInvoiceActionController = (deps: InvoiceActionDeps): InvoiceActionController => {
    const busy = new Set<string>();
    const publish = () => deps.onBusyChange(new Set(busy));

    const execute = async (action: DealInvoiceAction, invoice: DealInvoice): Promise<readonly string[]> => {
        const request = deps.getRequest();
        if (action === 'remove') {
            // версии номера смотрим до удаления: после него строка уже вне списка
            const needsReload = hasSiblingVersions(deps.getItems(), invoice);
            await deps.api.remove(invoice.id, request);
            deps.onRemoved(invoice.id);
            if (needsReload) await deps.reload();
            return [];
        }
        if (action === 'cancel') {
            const { warnings, ...updated } = await deps.api.cancel(invoice.id, request);
            deps.onUpdated(updated);
            return warnings ?? [];
        }
        deps.onUpdated(await deps.api.restore(invoice.id, request));
        return [];
    };

    return {
        run: async (action, invoice) => {
            if (busy.has(invoice.id)) return false;
            busy.add(invoice.id);
            publish();
            const messages = invoiceActionMessages(action, invoice.number);
            try {
                const warnings = await execute(action, invoice);
                deps.notify.success(messages.ok);
                // предупреждения идут после тоста успеха и сбоем действия не делают
                for (const text of warnings) deps.notify.warning(text);
                return true;
            } catch (failure) {
                deps.notify.error(messages.fail, requestErrorText(failure, 'Ошибка сервера'));
                const status = requestErrorStatus(failure);
                if (status !== null && STALE_STATUSES.includes(status)) await deps.reload();
                return false;
            } finally {
                busy.delete(invoice.id);
                publish();
            }
        },
    };
};
