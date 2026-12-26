import type { DealInvoice } from '@/modules/entities/deal-invoice';
// прямым путём: утилите нужна только строка метки, баррель тянет хуки журнала
import { STALE_INVOICE_LABEL } from '@/modules/entities/deal-invoice/lib/invoice-freshness-label';
import type { InvoiceIssuePlan } from './invoice-issue-plan.util';

/** Отметка «аннулировать прежний» для набора, по которому её ставили. */
export interface CancelOldMark {
    key: string;
    checked: boolean;
}

export interface CancelOldInput {
    /** Отметка менеджера; null — не трогал */
    mark: CancelOldMark | null;
    /** Ключ отмеченных наборов: выбор стал другим — отметка прежнего не действует */
    choiceKey: string;
    plan: InvoiceIssuePlan;
}

/**
 * Стоит ли «Аннулировать прежний неоплаченный счёт». Менеджер отмечал для этих
 * наборов — его отметка. Нет — при «Изменить текущий вариант» стоит: это
 * исправление ошибки, счёт по прежней сборке не нужен; иначе снята.
 */
export const isCancelOldChecked = ({ mark, choiceKey, plan }: CancelOldInput): boolean =>
    mark && mark.key === choiceKey ? mark.checked : plan === 'update-current';

/** Действующие счета варианта: выданы по нему, не аннулированы и не заменены новой версией. */
export const variantIssuedInvoices = (items: readonly DealInvoice[], variantSmartId: number | null): DealInvoice[] =>
    variantSmartId === null
        ? []
        : items.filter(
              invoice =>
                  (invoice.variantSmartId ?? null) === variantSmartId &&
                  invoice.status !== 'cancelled' &&
                  !invoice.superseded,
          );


/**
 * Строка у кнопок выбора: по варианту уже выставлены счета, и после изменения
 * они останутся в журнале с пометкой расхождения, если их не аннулировать.
 * Счетов нет — строки нет.
 */
export const variantUpdateWarning = (invoices: readonly Pick<DealInvoice, 'number'>[]): string | null => {
    if (invoices.length === 0) return null;
    const numbers = invoices.map(invoice => invoice.number).join(', ');
    return invoices.length === 1
        ? `По варианту уже выставлен счёт № ${numbers}: если его не аннулировать, в журнале он получит пометку «${STALE_INVOICE_LABEL}».`
        : `По варианту уже выставлены счета № ${numbers}: если их не аннулировать, в журнале они получат пометку «${STALE_INVOICE_LABEL}».`;
};
