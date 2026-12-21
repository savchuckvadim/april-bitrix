import type { DealInvoice } from '@/modules/entities/deal-invoice';

/** Что показывать: счета всех вариантов или только открытого сейчас. */
export type InvoicesScope = 'all' | 'current';

/** Название группы счетов без варианта. */
export const NO_VARIANT_GROUP_TITLE = 'Без варианта';

export interface InvoiceGroup {
    /** Устойчивый ключ группы для списка React. */
    key: string;
    variantSmartId: number | null;
    /** Заголовок; null — плоский список портала без вариантов, заголовка нет. */
    title: string | null;
    /** Группа открытого сейчас варианта. */
    isCurrent: boolean;
    invoices: DealInvoice[];
}

export interface GroupInvoicesInput {
    /** Счета сделки, свежие первыми. */
    invoices: readonly DealInvoice[];
    /** Вариант, открытый в конструкторе; null — открытого нет. */
    openVariantSmartId: number | null;
    /** На портале есть смарт вариантов: нет — один плоский список. */
    hasVariantSmart: boolean;
    scope: InvoicesScope;
    titleOf: (variantSmartId: number) => string;
}

/**
 * Группы счетов по вариантам. Группа открытого варианта идёт первой, остальные
 * в порядке самого свежего счёта, «Без варианта» последней. На портале без
 * смарта вариантов группа одна и без заголовка. Режим «Текущий» оставляет
 * группу открытого варианта (она может быть пустой: тогда групп нет); при
 * отсутствии открытого варианта режим ничего не отсекает.
 */
export const groupInvoices = ({
    invoices,
    openVariantSmartId,
    hasVariantSmart,
    scope,
    titleOf,
}: GroupInvoicesInput): InvoiceGroup[] => {
    if (!hasVariantSmart) {
        return invoices.length === 0
            ? []
            : [{ key: 'all', variantSmartId: null, title: null, isCurrent: false, invoices: [...invoices] }];
    }

    const byVariant = new Map<number | null, DealInvoice[]>();
    for (const invoice of invoices) {
        const bucket = byVariant.get(invoice.variantSmartId);
        if (bucket) bucket.push(invoice);
        else byVariant.set(invoice.variantSmartId, [invoice]);
    }

    const toGroup = (variantSmartId: number | null, list: DealInvoice[]): InvoiceGroup => ({
        key: variantSmartId === null ? 'none' : `variant-${variantSmartId}`,
        variantSmartId,
        title: variantSmartId === null ? NO_VARIANT_GROUP_TITLE : titleOf(variantSmartId),
        isCurrent: variantSmartId !== null && variantSmartId === openVariantSmartId,
        invoices: list,
    });

    const groups = [...byVariant.entries()]
        .filter(([variantSmartId]) => variantSmartId !== null)
        .map(([variantSmartId, list]) => toGroup(variantSmartId, list));
    const current = groups.filter(group => group.isCurrent);
    const others = groups.filter(group => !group.isCurrent);
    const withoutVariant = byVariant.get(null);

    if (scope === 'current' && openVariantSmartId !== null) return current;
    return [...current, ...others, ...(withoutVariant ? [toGroup(null, withoutVariant)] : [])];
};
