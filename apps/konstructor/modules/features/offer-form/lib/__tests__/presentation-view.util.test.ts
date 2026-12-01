import { describe, expect, it } from 'vitest';
import { INITIAL_PRESENTATION, type OfferPresentationState } from '@/modules/entities/offer-document';
import {
    ONE_PRESENTATION,
    TWO_PRESENTATIONS,
} from '@/modules/entities/offer-document/lib/__fixtures__/presentation-state';
import { describePresentation } from '../presentation-view.util';

const stateOf = (patch: Partial<OfferPresentationState>): OfferPresentationState => ({
    ...INITIAL_PRESENTATION,
    status: 'ready',
    ...patch,
});

describe('describePresentation', () => {
    it('презентаций нет — вопроса нет, окно перед формированием не нужно', () => {
        expect(describePresentation(stateOf({ items: [] })).visible).toBe(false);
    });

    it('«Да» и одна презентация: подпись, выбор не нужен', () => {
        const view = describePresentation(stateOf({ items: ONE_PRESENTATION, answer: true }));
        expect(view.visible).toBe(true);
        expect(view.singleLabel).not.toBeNull();
        expect(view.isPickerVisible).toBe(false);
        expect(view.missingHint).toBeNull();
    });

    it('«Да» и несколько презентаций без выбора: список и подсказка, «Сформировать» закрыто', () => {
        const view = describePresentation(stateOf({ items: TWO_PRESENTATIONS, answer: true }));
        expect(view.isPickerVisible).toBe(true);
        expect(view.missingHint).not.toBeNull();
    });

    it('выбрали презентацию из нескольких: подсказки нет', () => {
        const view = describePresentation(stateOf({ items: TWO_PRESENTATIONS, answer: true, dealId: 601 }));
        expect(view.selectedValue).toBe('601');
        expect(view.missingHint).toBeNull();
    });

    it('«Нет»: ни подписи, ни списка', () => {
        const view = describePresentation(stateOf({ items: TWO_PRESENTATIONS }));
        expect(view.answer).toBe(false);
        expect(view.isPickerVisible).toBe(false);
        expect(view.missingHint).toBeNull();
    });
});
