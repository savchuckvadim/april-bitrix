import type { ContractLayout } from '@/modules/entities/contract-document';

/** Кнопка делает один документ: договор по открытой сборке или общий договор на все варианты. */
export type OneContractScope = 'single' | 'common';

/** Что формирует кнопка договора в итоге: один договор или все договоры по вариантам. */
export type ContractGenerateScope = OneContractScope | 'all';

export interface ContractSummaryParts {
    /** Номер договора в итоге: у одного договора номер один, у договоров по вариантам номера лежат в их карточках. */
    showContractNumber: boolean;
    /** Кнопка формирования есть всегда, меняется только то, что она формирует. */
    generate: ContractGenerateScope;
}

const SUMMARY_PARTS: Record<ContractLayout, ContractSummaryParts> = {
    single: { showContractNumber: true, generate: 'single' },
    common: { showContractNumber: true, generate: 'common' },
    separate: { showContractNumber: false, generate: 'all' },
};

/**
 * Состав итога на экране «Договор» по раскладке. Отдельные договоры вариантов
 * заменяют одну кнопку на «все договоры» и уносят номер в карточки, общему
 * договору номер и кнопка нужны одни; без кнопки итог не остаётся никогда.
 */
export const contractSummaryParts = (layout: ContractLayout): ContractSummaryParts => SUMMARY_PARTS[layout];

export const CONTRACT_GENERATE_LABEL: Record<ContractGenerateScope, string> = {
    single: 'Сформировать договор',
    common: 'Сформировать договор',
    all: 'Сформировать все договоры',
};

export const CONTRACT_GENERATING_LABEL = 'Формирую…';

export interface ContractGenerateButtonInput {
    scope: ContractGenerateScope;
    /** Почему формировать нельзя (блокер своей раскладки, select-contract-blocker); null — можно */
    blocker: string | null;
    isGenerating: boolean;
}

export interface ContractGenerateButtonState {
    label: string;
    disabled: boolean;
    /** Текст под кнопкой: почему она неактивна; null — причины нет */
    reason: string | null;
}

/**
 * Кнопка договора не прячется: невозможное формирование делает её неактивной
 * и оставляет причину под ней.
 */
export const contractGenerateButtonState = ({
    scope,
    blocker,
    isGenerating,
}: ContractGenerateButtonInput): ContractGenerateButtonState => ({
    label: isGenerating ? CONTRACT_GENERATING_LABEL : CONTRACT_GENERATE_LABEL[scope],
    disabled: Boolean(blocker) || isGenerating,
    reason: blocker,
});
