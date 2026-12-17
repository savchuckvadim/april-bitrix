import { describe, expect, it } from 'vitest';
import { isInvoicesButtonVisible } from '../invoices-button.util';

describe('isInvoicesButtonVisible', () => {
    it('настройка включена и сделка открыта — кнопка есть', () => {
        expect(isInvoicesButtonVisible({ invoicesEnabled: true, dealId: 37844 })).toBe(true);
    });

    it('настройка выключена — кнопки нет даже при открытой сделке', () => {
        expect(isInvoicesButtonVisible({ invoicesEnabled: false, dealId: 37844 })).toBe(false);
    });

    it('сделки нет (работа из компании) — кнопки нет', () => {
        expect(isInvoicesButtonVisible({ invoicesEnabled: true, dealId: null })).toBe(false);
    });
});
