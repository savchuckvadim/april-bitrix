import type { ChoiceChipOption } from './ChoiceChips';

/**
 * Подпись на кнопке выпадающего множественного выбора: названия выбранных
 * через запятую в порядке справочника (длинное обрежется многоточием,
 * полностью — в подсказке); ничего не выбрано — плейсхолдер.
 */
export const choiceSelectLabel = (
    options: readonly ChoiceChipOption[],
    selected: readonly string[],
    placeholder: string,
): string => {
    const names = options
        .filter(option => selected.includes(option.code))
        .map(option => option.name);
    return names.length ? names.join(', ') : placeholder;
};
