import { describe, expect, it } from 'vitest';
import { dealNextBusyLabel, dealSummaryActions } from '../deal-summary-actions.util';

describe('кнопки «Итога» на шаге «Цены»', () => {
    it('сделка есть: одна кнопка «Далее», она сама сохраняет сделку, отдельной «Сохранить» нет', () => {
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

describe('«Далее» на время сохранения сделки', () => {
    it('идёт сохранение: кнопка показывает подпись отправки', () => {
        expect(dealNextBusyLabel({ nextSavesDeal: true, isSending: true, label: 'Записываю в сделку…' })).toBe(
            'Записываю в сделку…',
        );
    });

    it('сохранение не идёт: кнопка обычная', () => {
        expect(dealNextBusyLabel({ nextSavesDeal: true, isSending: false, label: 'Сохранить сделку' })).toBeNull();
    });

    it('«Далее» ничего не сохраняет: отправка кнопки «Создать сделку» на неё не влияет', () => {
        expect(dealNextBusyLabel({ nextSavesDeal: false, isSending: true, label: 'Создаю сделку…' })).toBeNull();
    });
});
