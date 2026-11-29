import { describe, expect, it } from 'vitest';
import { dealSummaryActions } from '../deal-summary-actions.util';

describe('кнопки «Итога» на шаге «Цены»', () => {
    it('сделка есть: одна кнопка «Далее», она сохраняет сделку в фоне, отдельной «Сохранить» нет', () => {
        expect(dealSummaryActions({ hasDeal: true, canSend: true })).toEqual({
            showDealSend: false,
            showNext: true,
            nextSavesDeal: true,
        });
    });

    it('сделки нет: «Создать сделку» вместо «Далее», «Далее» ничего не сохраняет', () => {
        expect(dealSummaryActions({ hasDeal: false, canSend: true })).toEqual({
            showDealSend: true,
            showNext: false,
            nextSavesDeal: false,
        });
    });

    it('главного товара нет: кнопки сделки нет, «Далее» остаётся простым переходом', () => {
        for (const hasDeal of [false, true]) {
            expect(dealSummaryActions({ hasDeal, canSend: false })).toEqual({
                showDealSend: false,
                showNext: true,
                nextSavesDeal: false,
            });
        }
    });

    it('«Далее» и «Создать сделку» никогда не стоят вместе', () => {
        for (const hasDeal of [false, true]) {
            for (const canSend of [false, true]) {
                const actions = dealSummaryActions({ hasDeal, canSend });
                expect(actions.showNext && actions.showDealSend).toBe(false);
            }
        }
    });
});
