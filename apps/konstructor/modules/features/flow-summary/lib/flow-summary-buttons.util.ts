export interface FlowSummaryButtonsInput {
    /** Есть куда вернуться: предыдущий шаг или стартовый экран */
    canGoBack: boolean;
    /** Подпись следующего шага; null на последнем шаге */
    nextLabel: string | null;
    /** Экран просит «Назад» над карточкой (false: стрелка стоит в его заголовке) */
    showBack: boolean;
    /** Экран просит «Далее» (false: вместо перехода у экрана своё действие) */
    showNext: boolean;
}

export interface FlowSummaryButtons {
    /** «Назад» над карточкой итога */
    back: boolean;
    /** Подпись «Далее: …»; null — кнопки перехода нет */
    nextLabel: string | null;
}

/**
 * Какие кнопки перехода есть у карточки итога. На последнем шаге («Документ»)
 * «Далее» некуда вести, поэтому выбор типа документа остаётся только со сводкой.
 */
export const flowSummaryButtons = ({
    canGoBack,
    nextLabel,
    showBack,
    showNext,
}: FlowSummaryButtonsInput): FlowSummaryButtons => ({
    back: showBack && canGoBack,
    nextLabel: showNext ? nextLabel : null,
});
