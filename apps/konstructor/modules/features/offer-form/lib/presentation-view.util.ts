import {
    PRESENTATION_REQUIRED_BLOCKER,
    isPresentationAnswered,
    isPresentationQuestionVisible,
    presentationLabel,
    selectedPresentation,
    type OfferPresentationState,
} from '@/modules/entities/offer-document';

/** Пункт выбора презентации: значение — номер сделки презентации. */
export interface PresentationOption {
    value: string;
    label: string;
}

/** Что показать в вопросе «Документы в продолжение презентации?». */
export interface PresentationView {
    /** У сделки есть презентации: вопрос задаётся */
    visible: boolean;
    answer: boolean;
    options: PresentationOption[];
    /** «Да» и одна презентация: подпись с названием, выбор не нужен */
    singleLabel: string | null;
    /** «Да» и несколько презентаций: список выбора */
    isPickerVisible: boolean;
    selectedValue: string;
    /** Подсказка, пока презентация из нескольких не выбрана; с ней КП не формируется */
    missingHint: string | null;
}

/**
 * Вопрос о презентации по состоянию (сохранённому или черновику окна): «Да» с
 * одной презентацией выбирает её сама, с несколькими нужен явный выбор.
 */
export const describePresentation = (presentation: OfferPresentationState): PresentationView => {
    const selected = selectedPresentation(presentation);
    const answered = isPresentationAnswered(presentation);
    const isSingle = presentation.items.length === 1;
    return {
        visible: isPresentationQuestionVisible(presentation),
        answer: answered,
        options: presentation.items.map(item => ({ value: String(item.id), label: presentationLabel(item) })),
        singleLabel: answered && isSingle && selected ? presentationLabel(selected) : null,
        isPickerVisible: answered && !isSingle,
        selectedValue: selected ? String(selected.id) : '',
        missingHint: answered && !selected ? PRESENTATION_REQUIRED_BLOCKER : null,
    };
};
