import { describe, expect, it } from 'vitest';
import type { CallPageGoalCriterionDto } from '@/modules/entities/call-page';
import { checkpointQuoteCaption, criterionQuoteCaption } from '../call-quote-caption';
import { criterion } from './call-goal.fixtures';
import { checkpoint } from './call-page-view.fixtures';

/*
 * Цитата под невыполненным пунктом — не доказательство, а ближайшее место в
 * разговоре: так и подписана. У выполненных и спорных — без подписи.
 */

const NEAREST = 'Ближайшее место в разговоре:';

describe('checkpointQuoteCaption — пункт методики', () => {
    it('пропущен — «Ближайшее место в разговоре:»', () => {
        expect(checkpointQuoteCaption(checkpoint({ status: 'missed' }))).toBe(NEAREST);
    });

    it('выполнен — без подписи', () => {
        expect(checkpointQuoteCaption(checkpoint())).toBeNull();
    });

    it('спорный «выполнен» — без подписи, как раньше', () => {
        expect(checkpointQuoteCaption(checkpoint({ disputed: true }))).toBeNull();
    });

    it('к звонку не относится — без подписи', () => {
        expect(checkpointQuoteCaption(checkpoint({ status: 'not_applicable' }))).toBeNull();
    });
});

describe('criterionQuoteCaption — критерий цели', () => {
    it('не выполнен — «Ближайшее место в разговоре:»', () => {
        expect(criterionQuoteCaption(criterion({ met: false, tone: 'bad' }))).toBe(NEAREST);
    });

    it('выполнен и «не определить» — без подписи', () => {
        expect(criterionQuoteCaption(criterion())).toBeNull();
        expect(criterionQuoteCaption(criterion({ met: null, tone: 'neutral' }))).toBeNull();
    });

    it('окраска незнакомая — по «выполнен»', () => {
        const raw = (met: boolean | null) =>
            ({ ...criterion(), tone: 'warn', met }) as unknown as CallPageGoalCriterionDto;
        expect(criterionQuoteCaption(raw(false))).toBe(NEAREST);
        expect(criterionQuoteCaption(raw(true))).toBeNull();
        expect(criterionQuoteCaption(raw(null))).toBeNull();
    });
});
