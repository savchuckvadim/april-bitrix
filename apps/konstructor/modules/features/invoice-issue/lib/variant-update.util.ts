import type { DealInvoice } from '@/modules/entities/deal-invoice';
// прямым путём: утилите нужна только строка метки, баррель тянет хуки журнала
import { STALE_INVOICE_LABEL } from '@/modules/entities/deal-invoice/lib/invoice-freshness-label';
import { isCurrentVariantPlan, type InvoiceIssuePlan } from './invoice-issue-plan.util';

/** Отметка «аннулировать прежний» для набора, по которому её ставили. */
export interface CancelOldMark {
    key: string;
    checked: boolean;
}

export interface CancelOldInput {
    /** Отметка менеджера или зафиксированная нажатием; null — не трогали */
    mark: CancelOldMark | null;
    /** Ключ отмеченных наборов: выбор стал другим — отметка прежнего не действует */
    choiceKey: string;
    plan: InvoiceIssuePlan;
}

/**
 * Стоит ли «Аннулировать прежний неоплаченный счёт». Отметка для этих наборов
 * есть — она. Нет — при «Изменить текущий вариант» стоит: это исправление
 * ошибки, счёт по прежней сборке не нужен; иначе снята.
 */
export const isCancelOldChecked = ({ mark, choiceKey, plan }: CancelOldInput): boolean =>
    mark && mark.key === choiceKey ? mark.checked : plan === 'update-current';

export interface CancelOnSubmitInput extends CancelOldInput {
    /** Прежние счета отмеченных наборов, которые форма предлагает аннулировать */
    candidates: readonly Pick<DealInvoice, 'id'>[];
}

export interface CancelOnSubmit {
    /** Отметка после нажатия: зафиксирована, чтобы повтор нёс то же тело */
    mark: CancelOldMark | null;
    cancelInvoiceIds: string[];
}

/**
 * Что уходит с нажатой кнопкой: прежние счета аннулируются только у счёта к тому
 * же варианту, новый вариант их не трогает. Отметка фиксируется, как номер:
 * после записи сборки план формы становится «как есть», и умолчание сменилось бы
 * на «снята» — повтор ушёл бы с другим телом и новым ключом операции.
 */
export const cancelOnSubmit = ({ plan, mark, choiceKey, candidates }: CancelOnSubmitInput): CancelOnSubmit => {
    if (!isCurrentVariantPlan(plan)) return { mark, cancelInvoiceIds: [] };
    const checked = isCancelOldChecked({ mark, choiceKey, plan });
    return {
        mark: { key: choiceKey, checked },
        cancelInvoiceIds: checked ? candidates.map(invoice => invoice.id) : [],
    };
};

/**
 * Строка у кнопок выбора: по затронутым правкой наборам варианта уже выставлены
 * неоплаченные счета, и после изменения они останутся в журнале с пометкой
 * расхождения, если их не аннулировать. Счетов нет — строки нет.
 */
export const variantUpdateWarning = (invoices: readonly Pick<DealInvoice, 'number'>[]): string | null => {
    if (invoices.length === 0) return null;
    const numbers = invoices.map(invoice => invoice.number).join(', ');
    return invoices.length === 1
        ? `По варианту уже выставлен счёт № ${numbers}: если его не аннулировать, в журнале он получит пометку «${STALE_INVOICE_LABEL}».`
        : `По варианту уже выставлены счета № ${numbers}: если их не аннулировать, в журнале они получат пометку «${STALE_INVOICE_LABEL}».`;
};

/** Подпись под второй кнопкой выбора: новый вариант прежние счета не трогает. */
export const NEW_VARIANT_KEEPS_INVOICES = 'Прежние счета варианта остаются';
