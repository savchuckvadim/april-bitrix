import type { InvoiceIssuePlan } from './invoice-issue-plan.util';

/** Номер, введённый в форме, и поставщик, при котором его ввели. */
export interface TypedInvoiceNumber {
    value: string;
    providerId: string | null;
}

export interface ShownInvoiceNumberInput {
    typed: TypedInvoiceNumber | null;
    /** Текущий поставщик */
    providerId: string | null;
    plan: InvoiceIssuePlan;
    /** Номер сделки или экрана КП (selectInitialInvoiceNumber) */
    initialNumber: string;
}

/**
 * Номер в поле формы. Введённый держится, пока поставщик тот же: у другого
 * поставщика свой нумератор. Ввода нет — номер сделки; новый вариант
 * начинается с пустого номера.
 */
export const shownInvoiceNumber = ({ typed, providerId, plan, initialNumber }: ShownInvoiceNumberInput): string => {
    if (typed && typed.providerId === providerId) return typed.value;
    return plan === 'new-variant' ? '' : initialNumber;
};

/** Зафиксировать показанный номер: ввод при этом поставщике остаётся как есть. */
export const pinTypedNumber = (
    typed: TypedInvoiceNumber | null,
    shown: string,
    providerId: string | null,
): TypedInvoiceNumber =>
    typed && typed.providerId === providerId ? typed : { value: shown, providerId };
