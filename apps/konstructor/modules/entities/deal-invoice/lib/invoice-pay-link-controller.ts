import type { DealInvoice, DealInvoicePayLinkResult } from '../model';
import type { DealInvoiceHelper } from './api/deal-invoice-helper';
import { parsePayLinkError, type PayLinkError } from './invoice-pay-link.util';

export interface PayLinkDeps {
    api: Pick<DealInvoiceHelper, 'createPayLink'>;
    /** Сделка, на вкладке которой открыт счёт; читается на каждую выдачу. */
    getScope: () => { domain: string; dealId: number };
    /** Ссылка выдана: строка счёта обновляется на месте. */
    onCreated: (invoiceId: string, result: DealInvoicePayLinkResult) => void;
    /** Перечитать список (один запрос): после отказа «сумма изменилась» строка должна показать нынешнее состояние. */
    reload: () => Promise<void>;
}

export type PayLinkOutcome =
    | { type: 'created'; result: DealInvoicePayLinkResult }
    | { type: 'failed'; error: PayLinkError }
    /** По этому счёту запрос уже идёт: повторный не ушёл. */
    | { type: 'busy' };

export interface PayLinkController {
    create: (invoice: Pick<DealInvoice, 'id'>, email: string) => Promise<PayLinkOutcome>;
}

/**
 * Выдача ссылки на оплату без React. Повторный клик по счёту, пока запрос идёт,
 * второго запроса не шлёт. Сбой сервиса оплат возвращается исходом, а не
 * исключением: работа со счетами от него не зависит.
 */
export const createPayLinkController = (deps: PayLinkDeps): PayLinkController => {
    const inFlight = new Set<string>();
    return {
        create: async (invoice, email) => {
            if (inFlight.has(invoice.id)) return { type: 'busy' };
            inFlight.add(invoice.id);
            try {
                const { domain, dealId } = deps.getScope();
                const result = await deps.api.createPayLink(invoice.id, {
                    domain,
                    dealId,
                    email: email.trim(),
                });
                deps.onCreated(invoice.id, result);
                return { type: 'created', result };
            } catch (failure) {
                const error = parsePayLinkError(failure);
                if (error.code === 'PAY_LINK_AMOUNT_CHANGED') {
                    try {
                        await deps.reload();
                    } catch {
                        // перечитывание вторично: отказ уже в исходе
                    }
                }
                return { type: 'failed', error };
            } finally {
                inFlight.delete(invoice.id);
            }
        },
    };
};
