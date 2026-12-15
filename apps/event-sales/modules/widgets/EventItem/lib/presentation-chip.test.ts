import { describe, expect, it } from 'vitest';
import { EventItemResultType } from '../model/EventItemSlice';
import { shouldShowPresentationChip } from './presentation-chip';

const base = {
    withPresentationButton: false,
    isPresTask: true,
    isPresentationDone: false,
    resultType: EventItemResultType.NORESULT,
};

describe('shouldShowPresentationChip', () => {
    it('задача-презентация, «Нерезультативно» — чипа нет', () => {
        expect(shouldShowPresentationChip(base)).toBe(false);
    });

    it('даже если отметка уже стоит — чипа нет', () => {
        expect(
            shouldShowPresentationChip({ ...base, isPresentationDone: true }),
        ).toBe(false);
    });

    it('задача-презентация без формы результата (ТМЦ, лид) — чип есть', () => {
        expect(shouldShowPresentationChip({ ...base, resultType: null })).toBe(
            true,
        );
    });

    it('непрезентационное событие, «Нерезультативно», отметка стоит — чип есть', () => {
        expect(
            shouldShowPresentationChip({
                ...base,
                isPresTask: false,
                isPresentationDone: true,
            }),
        ).toBe(true);
    });

    it('непрезентационное событие без отметки — чипа нет', () => {
        expect(shouldShowPresentationChip({ ...base, isPresTask: false })).toBe(
            false,
        );
    });

    it('кнопка в карточке комментария — чип не дублируем', () => {
        expect(
            shouldShowPresentationChip({
                ...base,
                withPresentationButton: true,
                resultType: EventItemResultType.RESULT,
            }),
        ).toBe(false);
    });
});
