import type { DealInvoice } from '../model';

/** Какие наборы варианта выставляются: общий и номера наборов для сравнения (с нуля). */
export interface IssuedSetsSelection {
    includeGeneral: boolean;
    alternativeIndexes: readonly number[];
}

/**
 * Прежние неоплаченные счета тех же наборов того же варианта: их можно
 * аннулировать вместе с выдачей нового. Берутся действующие версии (не заменены,
 * не аннулированы, не оплачены, ни частично), которые бэк разрешает аннулировать.
 * `variantSmartId` null означает «без варианта»: ищем среди счетов без варианта.
 */
export const cancelableInvoices = (
    items: readonly DealInvoice[],
    variantSmartId: number | null,
    selection: IssuedSetsSelection,
): DealInvoice[] =>
    items.filter(invoice => {
        if (invoice.superseded || !invoice.canCancel || invoice.status !== 'issued') return false;
        if ((invoice.variantSmartId ?? null) !== variantSmartId) return false;
        if (invoice.setKind === 'general') return selection.includeGeneral;
        return invoice.setIndex !== null && selection.alternativeIndexes.includes(invoice.setIndex);
    });
