import type { DealInvoice, IssuedSetsSelection } from '@/modules/entities/deal-invoice';
import type { RowSet } from '@/modules/entities/row-set';

/** Какие наборы менеджер отметил к выставлению: общий и наборы для сравнения по id. */
export interface SetsChoice {
    includeGeneral: boolean;
    alternativeIds: string[];
}

/** Название основного блока в подписях. */
export const GENERAL_SET_TITLE = 'Основной блок';

/** Название набора для сравнения по номеру в сборке (с нуля): одно на все подписи. */
export const alternativeSetTitle = (index: number): string => `Набор ${index + 1} для сравнения`;

/** Название набора счёта из журнала. */
export const invoiceSetTitle = (invoice: Pick<DealInvoice, 'setKind' | 'setIndex'>): string =>
    invoice.setKind === 'general' ? GENERAL_SET_TITLE : alternativeSetTitle(invoice.setIndex ?? 0);

/** Пустой набор для сравнения выставлять нечего: в выборе он недоступен. */
export const isSelectableSet = (set: RowSet): boolean => set.rows.length > 0;

/** Общий набор отмечен, наборы для сравнения нет: обычный счёт по сборке. */
export const initialSetsChoice = (): SetsChoice => ({ includeGeneral: true, alternativeIds: [] });

export const toggleGeneral = (choice: SetsChoice): SetsChoice => ({
    ...choice,
    includeGeneral: !choice.includeGeneral,
});

export const toggleAlternative = (choice: SetsChoice, id: string): SetsChoice => ({
    ...choice,
    alternativeIds: choice.alternativeIds.includes(id)
        ? choice.alternativeIds.filter(item => item !== id)
        : [...choice.alternativeIds, id],
});

/** Отмеченные наборы для сравнения, которые есть в сборке и не пусты, в порядке сборки. */
export const selectedAlternatives = (choice: SetsChoice, alternative: readonly RowSet[]): RowSet[] =>
    alternative.filter(set => isSelectableSet(set) && choice.alternativeIds.includes(set.id));

/** Ничего не отмечено: выставлять нечего. */
export const isNothingChosen = (choice: SetsChoice, alternative: readonly RowSet[]): boolean =>
    !choice.includeGeneral && selectedAlternatives(choice, alternative).length === 0;

/** Номера отмеченных наборов для сравнения в полной сборке, с нуля: уходят в `alternativeIndexes`. */
export const chosenAlternativeIndexes = (choice: SetsChoice, alternative: readonly RowSet[]): number[] =>
    alternative.flatMap((set, index) =>
        isSelectableSet(set) && choice.alternativeIds.includes(set.id) ? [index] : [],
    );

/** Наборы в терминах журнала счетов: номера наборов для сравнения те же, что в сборке. */
export const issuedSetsSelection = (choice: SetsChoice, alternative: readonly RowSet[]): IssuedSetsSelection => ({
    includeGeneral: choice.includeGeneral,
    alternativeIndexes: chosenAlternativeIndexes(choice, alternative),
});
