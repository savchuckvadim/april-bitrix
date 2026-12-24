const LEAVE_REVERT_TEXT = 'Правки формы не сохранены';

/**
 * Тост при уходе с формы счёта без счёта. Вместе с правками вернулся прежний
 * поставщик — называем его: выбирали поставщика в шапке, и без этих слов КП
 * легко сделать на другого. null — поставщик не менялся.
 */
export const leaveRevertText = (returnedProviderName: string | null): string =>
    returnedProviderName
        ? `${LEAVE_REVERT_TEXT}. Поставщик сделки снова «${returnedProviderName}»`
        : LEAVE_REVERT_TEXT;
