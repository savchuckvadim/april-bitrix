import {
    CheckPresentationFieldType,
    CheckPresentationItem,
    CheckPresentationValue,
} from '../type/check-presentation-type';
import { isDesireAnswered } from './check-presentation.desire';

/**
 * Заполнен ли ответ по пункту (с учётом типа).
 *
 * Для пункта с подвопросами значение — уже собранная строка
 * (`composeSurveyBlockValue`): она непуста ровно тогда, когда менеджер
 * написал хоть что-то в строке Вопроса или ответил хоть на один
 * подвопрос — это и есть обязательность родителя (02.09).
 *
 * «Желание» заполнено, когда сделан выбор «Хочу / Не хочу»: текст без
 * выбора (старый ответ «Хвоста») ответом на пункт не считается.
 */
export const isAnswerFilled = (
    item: CheckPresentationItem,
    value: CheckPresentationValue | undefined,
): boolean => {
    if (item.type === CheckPresentationFieldType.DESIRE) {
        return isDesireAnswered(value);
    }
    return typeof value === 'string' && value.trim().length > 0;
};

/** id обязательных пунктов, которые ещё не заполнены. */
export const getMissingRequiredIds = (
    items: CheckPresentationItem[],
    answers: Record<string, CheckPresentationValue>,
): string[] =>
    items
        .filter(
            item => item.required && !isAnswerFilled(item, answers[item.id]),
        )
        .map(item => item.id);
