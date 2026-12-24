import type { InvoicesScope } from './group-invoices.util';

export interface InvoicesEmptyNoteInput {
    scope: InvoicesScope;
    /** Выбран один поставщик */
    isProviderFiltered: boolean;
}

/** Подсказка, когда счета у сделки есть, а под выбранные условия не попал ни один. */
export const invoicesEmptyNote = ({ scope, isProviderFiltered }: InvoicesEmptyNoteInput): string => {
    if (!isProviderFiltered) {
        return 'По текущему варианту счетов пока нет. Переключите на «Все», чтобы увидеть счета других вариантов.';
    }
    return scope === 'current'
        ? 'У текущего варианта счетов этого поставщика нет. Переключите на «Все» или выберите всех поставщиков.'
        : 'Счетов этого поставщика нет. Выберите всех поставщиков.';
};
