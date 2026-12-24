import { describe, expect, it } from 'vitest';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { BUILD_STEPS, isSavedOnLeave } from '../save-on-leave.util';

describe('уход «домой» сохраняет сборку', () => {
    it.each(BUILD_STEPS)('с шага «%s» — да', step => {
        expect(isSavedOnLeave(step, false)).toBe(true);
    });

    it('с других экранов — нет', () => {
        expect(isSavedOnLeave(null, false)).toBe(false);
    });

    it.each([ROUTE_KONSTRUCTOR.PARAMS, ROUTE_KONSTRUCTOR.COMPLECT] as const)(
        'новый вариант брошен на шаге «%s»: товары сделки не трогаем',
        step => {
            expect(isSavedOnLeave(step, true)).toBe(false);
        },
    );

    it('новый вариант дошёл до «Цен»: сохраняется', () => {
        expect(isSavedOnLeave(ROUTE_KONSTRUCTOR.PRICES, true)).toBe(true);
    });
});
