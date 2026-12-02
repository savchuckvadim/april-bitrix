import { describe, expect, it } from 'vitest';
import { CALL_REVIEW_TEXT, callReviewWording } from '..';

/*
 * При скрытых видом разбора оценках блок «Оценка руководителя» говорит о
 * разборе AI, а не об оценке. Без вида разбора и при видимых оценках —
 * прежние тексты, слово в слово.
 */

describe('callReviewWording — оценки видны (как раньше)', () => {
    const wording = callReviewWording(false);

    it('тексты — прежние', () => {
        expect(wording).toEqual({
            commentPlaceholder:
                'Что разбор понял верно, а что нет; как бы вы оценили звонок и почему. Можно подробно.',
            chooseAgree:
                'Ответьте, согласны ли вы с оценкой AI, — без этого отзыв не сохранится',
            colleagueAgree: 'согласен с оценкой AI',
            colleagueDisagree: 'не согласен с оценкой AI',
        });
    });

    it('это те же строки, что в справочнике текстов', () => {
        expect(wording.commentPlaceholder).toBe(CALL_REVIEW_TEXT.comment.placeholder);
        expect(wording.chooseAgree).toBe(CALL_REVIEW_TEXT.save.chooseAgree);
        expect(wording.colleagueAgree).toBe(CALL_REVIEW_TEXT.colleagues.agree);
        expect(wording.colleagueDisagree).toBe(CALL_REVIEW_TEXT.colleagues.disagree);
    });
});

describe('callReviewWording — оценки скрыты', () => {
    const wording = callReviewWording(true);

    it('о разборе AI, без слов про оценку', () => {
        expect(wording).toEqual({
            commentPlaceholder: 'Что разбор понял верно, а что нет и почему. Можно подробно.',
            chooseAgree:
                'Ответьте, согласны ли вы с разбором AI, — без этого отзыв не сохранится',
            colleagueAgree: 'согласен с разбором AI',
            colleagueDisagree: 'не согласен с разбором AI',
        });
    });

    it('ни в одной строке нет «оцен…»', () => {
        for (const text of Object.values(wording)) {
            expect(text.toLowerCase()).not.toContain('оцен');
        }
    });
});
