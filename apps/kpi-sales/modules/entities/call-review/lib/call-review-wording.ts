/**
 * Слова блока «Оценка руководителя», зависящие от вида разбора портала:
 * оценки скрыты — говорим о разборе AI, а не об оценке. Без вида разбора и
 * при видимых оценках — прежние тексты. Чистая функция.
 */
import { CALL_REVIEW_TEXT as T } from './call-review.texts';

export interface CallReviewWording {
    /** Подсказка в поле комментария. */
    commentPlaceholder: string;
    /** Ошибка сохранения без ответа «Да» / «Нет». */
    chooseAgree: string;
    /** Отзыв коллеги: согласен с AI. */
    colleagueAgree: string;
    /** Отзыв коллеги: не согласен с AI. */
    colleagueDisagree: string;
}

export const callReviewWording = (hideScores: boolean): CallReviewWording =>
    hideScores
        ? {
              commentPlaceholder: T.comment.placeholderNoScores,
              chooseAgree: T.save.chooseAgreeNoScores,
              colleagueAgree: T.colleagues.agreeNoScores,
              colleagueDisagree: T.colleagues.disagreeNoScores,
          }
        : {
              commentPlaceholder: T.comment.placeholder,
              chooseAgree: T.save.chooseAgree,
              colleagueAgree: T.colleagues.agree,
              colleagueDisagree: T.colleagues.disagree,
          };
