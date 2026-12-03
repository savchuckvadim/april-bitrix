import {
    CheckPresentationFieldType,
    CheckPresentationItem,
    CheckPresentationValue,
} from '../type/check-presentation-type';
import {
    desireDraftFromValue,
    isDesireAnswered,
    type DesireDraft,
} from './check-presentation.desire';

/** Черновики пункта «Желание» по id пункта (`checkPresentation.desire`). */
export type DesireDrafts = Readonly<Record<string, DesireDraft>>;

const NO_DRAFTS: DesireDrafts = {};

/**
 * Заполнен ли ответ по пункту (с учётом типа).
 *
 * Текстовый пункт — одно поле (03.12.2026): заполнен, когда в нём есть
 * текст. Сохранённое прежней формой значение (общий ответ, строки
 * «N. вопрос — ответ») — тоже текст и считается так же.
 *
 * «Желание» заполнено, когда сделан выбор «Хочу / Не хочу / Не выяснил» —
 * по черновику формы, а без него по разобранному значению: текст без
 * выбора (старый ответ «Хвоста», набранная причина) ответом на пункт не
 * считается. «Не выяснил» — такой же выбор: пункт им закрыт.
 */
export const isAnswerFilled = (
    item: CheckPresentationItem,
    value: CheckPresentationValue | undefined,
    desire?: DesireDraft,
): boolean => {
    if (item.type === CheckPresentationFieldType.DESIRE) {
        return isDesireAnswered(desire ?? desireDraftFromValue(value));
    }
    return typeof value === 'string' && value.trim().length > 0;
};

/** id обязательных пунктов, которые ещё не заполнены. */
export const getMissingRequiredIds = (
    items: CheckPresentationItem[],
    answers: Record<string, CheckPresentationValue>,
    desire: DesireDrafts = NO_DRAFTS,
): string[] =>
    items
        .filter(
            item =>
                item.required &&
                !isAnswerFilled(item, answers[item.id], desire[item.id]),
        )
        .map(item => item.id);
