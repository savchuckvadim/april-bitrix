import { describe, expect, it } from 'vitest';
import {
    INVOICE_INN_INVALID_BLOCKER,
    INVOICE_INN_REQUIRED_BLOCKER,
    invoiceInnBlocker,
    invoiceInnProblem,
    isRequisitesBlocker,
} from '../invoice-inn.util';

describe('invoiceInnBlocker', () => {
    it('счёт просят, ИНН в текущем реквизите нет — формирование закрыто', () => {
        expect(invoiceInnBlocker(true, null)).toBe(INVOICE_INN_REQUIRED_BLOCKER);
        expect(invoiceInnProblem(true, null)).toBe('missing');
    });

    it('счёт просят, ИНН в реквизите верный — можно: 10 цифр у организации, 12 у ИП и физлица', () => {
        expect(invoiceInnBlocker(true, '7707083893')).toBeNull();
        expect(invoiceInnBlocker(true, '500100732259')).toBeNull();
    });

    it('ИНН не сходится по контрольной сумме или не той длины — формирование закрыто', () => {
        expect(invoiceInnBlocker(true, '7707083894')).toBe(INVOICE_INN_INVALID_BLOCKER);
        expect(invoiceInnBlocker(true, '12345')).toBe(INVOICE_INN_INVALID_BLOCKER);
        expect(invoiceInnProblem(true, '7707083894')).toBe('invalid');
    });

    it('пробелы в верном ИНН проверке не мешают', () => {
        expect(invoiceInnBlocker(true, '7707 083893')).toBeNull();
    });

    it('КП без счёта ИНН не требует и не проверяет', () => {
        expect(invoiceInnBlocker(false, null)).toBeNull();
        expect(invoiceInnBlocker(false, '7707083894')).toBeNull();
    });
});

describe('isRequisitesBlocker', () => {
    it('ссылка на реквизиты нужна только у блокеров про ИНН', () => {
        expect(isRequisitesBlocker(INVOICE_INN_REQUIRED_BLOCKER)).toBe(true);
        expect(isRequisitesBlocker(INVOICE_INN_INVALID_BLOCKER)).toBe(true);
        expect(isRequisitesBlocker('Выберите поставщика')).toBe(false);
        expect(isRequisitesBlocker(null)).toBe(false);
    });
});
