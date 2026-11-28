/** Что формирует кнопка договора в итоге: один договор или все договоры по вариантам. */
export type ContractGenerateScope = 'single' | 'all';

export interface ContractSummaryParts {
    /** Номер договора в итоге: у одного договора номер один, у договоров по вариантам номера лежат в их карточках. */
    showContractNumber: boolean;
    /** Кнопка формирования есть всегда, меняется только то, что она формирует. */
    generate: ContractGenerateScope;
}

/**
 * Состав итога на экране «Договор». Договорные единицы (варианты продаются
 * вместе) заменяют одну кнопку на «все договоры» и уносят номер в карточки,
 * но кнопки в итоге не убирают.
 */
export const contractSummaryParts = (hasUnits: boolean): ContractSummaryParts => ({
    showContractNumber: !hasUnits,
    generate: hasUnits ? 'all' : 'single',
});

export const CONTRACT_GENERATE_LABEL: Record<ContractGenerateScope, string> = {
    single: 'Сформировать договор',
    all: 'Сформировать все договоры',
};

export const CONTRACT_GENERATING_LABEL = 'Формирую…';

/** Причина неактивной кнопки «все договоры», пока формы договоров грузятся. */
export const CONTRACT_FORMS_LOADING_REASON = 'Формы договоров ещё загружаются';

export interface ContractGenerateButtonInput {
    scope: ContractGenerateScope;
    /** Почему формировать нельзя (contractGenerateBlocker); null — можно */
    blocker: string | null;
    isGenerating: boolean;
    /** Формы договорных единиц ещё грузятся: спецификации в них нет */
    isFormLoading: boolean;
}

export interface ContractGenerateButtonState {
    label: string;
    disabled: boolean;
    /** Текст под кнопкой: почему она неактивна; null — причины нет */
    reason: string | null;
}

/**
 * Кнопка договора не прячется: невозможное формирование делает её неактивной
 * и оставляет причину под ней. Формы единиц касаются только «всех договоров»:
 * одному договору хватает живого состояния сборки.
 */
export const contractGenerateButtonState = ({
    scope,
    blocker,
    isGenerating,
    isFormLoading,
}: ContractGenerateButtonInput): ContractGenerateButtonState => {
    const isWaitingForms = scope === 'all' && isFormLoading;
    return {
        label: isGenerating ? CONTRACT_GENERATING_LABEL : CONTRACT_GENERATE_LABEL[scope],
        disabled: Boolean(blocker) || isGenerating || isWaitingForms,
        reason: blocker ?? (isWaitingForms ? CONTRACT_FORMS_LOADING_REASON : null),
    };
};
