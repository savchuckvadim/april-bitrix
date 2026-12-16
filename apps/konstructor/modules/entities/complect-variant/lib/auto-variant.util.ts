/**
 * Когда сохранение сделки само создаёт вариант: первое сохранение сделки без
 * вариантов и первое сохранение после «Нового варианта».
 */

export interface AutoVariantInput {
    /** На портале есть смарт вариантов */
    hasSmart: boolean;
    dealId: number | null;
    /** Список вариантов загружен */
    isListReady: boolean;
    recordsCount: number;
    openVariantSmartId: number | null;
    /** Идёт запись над вариантами */
    isBusy: boolean;
    /** Менеджер нажал «Новый вариант» и ещё не сохранил новую сборку */
    isNewVariantPending: boolean;
    /** В сборке есть главная строка */
    hasMainRow: boolean;
    /**
     * Открыт «следующий период» сервисного отдела: слепок пишется в запись
     * сервисного смарта, и вариант сделки из этой сборки заводить нельзя.
     */
    isServiceSmartMode: boolean;
}

export const shouldCreateVariantOnSave = (input: AutoVariantInput): boolean => {
    if (!input.hasSmart || !input.dealId) return false;
    if (!input.isListReady || input.isBusy || !input.hasMainRow) return false;
    if (input.isServiceSmartMode) return false;
    // сборка уже принадлежит варианту: её сохранение пишет в него
    if (input.openVariantSmartId !== null) return false;
    return input.isNewVariantPending || input.recordsCount === 0;
};
