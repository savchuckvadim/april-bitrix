import { isSameSet, type BuildLike } from '@/modules/entities/complect-variant';
import { cancelableInvoices, type DealInvoice, type IssuedSetsSelection } from '@/modules/entities/deal-invoice';
// прямым путём: баррель счетов эту сверку не отдаёт, она тянет каталог и строки документов
import type { InvoiceFreshness } from '@/modules/entities/deal-invoice/lib/is-invoice-current.util';
import type { RowSet } from '@/modules/entities/row-set';

/** Состав счёта против живого набора его варианта (getInvoiceFreshness), без оглядки на статус. */
export type InvoiceFreshnessOf = (invoice: DealInvoice) => InvoiceFreshness;

/**
 * Наборы для сравнения в форме не удаляли и не переставляли. Журнал знает набор
 * счёта только по номеру: после удаления или перестановки номер указывает уже на
 * другой набор. Наборы, добавленные в конец, номеров не сдвигают. `opened` —
 * наборы при открытии формы; null — сборки не было, прежних счетов у неё нет.
 */
export const isAlternativeOrderKept = (opened: readonly string[] | null, live: readonly RowSet[]): boolean =>
    opened === null || opened.every((id, index) => live[index]?.id === id);

/** Счета варианта из журнала и как их сверять с живой сборкой. */
export interface VariantInvoicesInput {
    invoices: readonly DealInvoice[];
    /** Вариант счёта; null — счета без варианта */
    variantSmartId: number | null;
    freshnessOf: InvoiceFreshnessOf;
    /** isAlternativeOrderKept: номера наборов для сравнения в журнале ещё указывают на свои наборы */
    isOrderKept: boolean;
}

export interface ChosenInvoicesInput extends VariantInvoicesInput {
    /** Отмеченные наборы, номера наборов для сравнения — по живой сборке */
    selection: IssuedSetsSelection;
}

const isOfVariant = (invoice: DealInvoice, variantSmartId: number | null): boolean =>
    (invoice.variantSmartId ?? null) === variantSmartId;

const isChosen = (invoice: DealInvoice, selection: IssuedSetsSelection): boolean =>
    invoice.setKind === 'general'
        ? selection.includeGeneral
        : invoice.setIndex !== null && selection.alternativeIndexes.includes(invoice.setIndex);

/**
 * Состав счёта совпал с живым набором: выдача по этому набору даст ту же строку
 * журнала. Набор для сравнения после удаления или перестановки сверить нельзя.
 */
const matchesLive = (invoice: DealInvoice, { freshnessOf, isOrderKept }: VariantInvoicesInput): boolean =>
    (invoice.setKind === 'general' || isOrderKept) && freshnessOf(invoice) === 'current';

/**
 * Состав отмеченных наборов разошёлся с последним счётом этого варианта и набора
 * (любого статуса: номер аннулированного тоже занят своим составом). Прежний номер
 * тогда занят другим составом, и счёт берёт новый у нумератора. Сверить нельзя
 * (нет каталога, набор сдвинулся) — тоже расхождение: старый номер не уйдёт под
 * другой состав.
 */
export const isChosenCompositionChanged = (input: ChosenInvoicesInput): boolean =>
    input.invoices.some(
        invoice =>
            !invoice.superseded &&
            isOfVariant(invoice, input.variantSmartId) &&
            isChosen(invoice, input.selection) &&
            !matchesLive(invoice, input),
    );

/**
 * Прежние неоплаченные счета отмеченных наборов, которые можно аннулировать
 * вместе с выдачей (cancelableInvoices). Счёт с тем же составом не предлагается:
 * выдача вернёт его же. Наборы для сравнения после удаления или перестановки в
 * форме не предлагаются: по номеру ушёл бы счёт другого набора.
 */
export const issueCancelCandidates = (input: ChosenInvoicesInput): DealInvoice[] =>
    cancelableInvoices(input.invoices, input.variantSmartId, input.selection).filter(
        invoice => (invoice.setKind === 'general' || input.isOrderKept) && !matchesLive(invoice, input),
    );

export interface TouchedInvoicesInput extends VariantInvoicesInput {
    /** Сборка при открытии формы; null — сборки не было */
    base: BuildLike | null;
    live: BuildLike;
}

/** Правка в форме затронула набор счёта: регион или строки этого набора стали другими. */
export const isInvoiceSetTouched = (
    invoice: Pick<DealInvoice, 'setKind' | 'setIndex'>,
    { base, live, isOrderKept }: Pick<TouchedInvoicesInput, 'base' | 'live' | 'isOrderKept'>,
): boolean => {
    if (!base) return false;
    if (base.regionCode !== live.regionCode) return true;
    if (invoice.setKind === 'general') return !isSameSet(base.general, live.general);
    if (!isOrderKept || invoice.setIndex === null) return true;
    const before = base.alternative[invoice.setIndex];
    const after = live.alternative[invoice.setIndex];
    return !before || !after || !isSameSet(before, after);
};

/**
 * Действующие неоплаченные счета варианта, чьи наборы правка затронула и чей
 * состав теперь расходится с набором: о них строка у кнопок выбора. Оплаченные
 * и счета нетронутых наборов в неё не входят.
 */
export const touchedUnpaidInvoices = (input: TouchedInvoicesInput): DealInvoice[] =>
    input.invoices.filter(
        invoice =>
            !invoice.superseded &&
            invoice.status === 'issued' &&
            isOfVariant(invoice, input.variantSmartId) &&
            isInvoiceSetTouched(invoice, input) &&
            !matchesLive(invoice, input),
    );
