import { describe, expect, it } from 'vitest';
import {
    INVOICE_INN_REQUIRED_BLOCKER,
    invoiceInnBlocker,
    isRequisitesBlocker,
} from '../invoice-inn.util';

describe('invoiceInnBlocker', () => {
    it('счёт просят, ИНН в текущем реквизите нет — формирование закрыто', () => {
        expect(invoiceInnBlocker(true, null)).toBe(INVOICE_INN_REQUIRED_BLOCKER);
    });

    it('счёт просят, ИНН в реквизите есть — можно', () => {
        expect(invoiceInnBlocker(true, '7707083893')).toBeNull();
    });

    it('КП без счёта ИНН не требует', () => {
        expect(invoiceInnBlocker(false, null)).toBeNull();
    });
});

describe('isRequisitesBlocker', () => {
    it('ссылка на реквизиты нужна только у блокера про ИНН', () => {
        expect(isRequisitesBlocker(INVOICE_INN_REQUIRED_BLOCKER)).toBe(true);
        expect(isRequisitesBlocker('Выберите поставщика')).toBe(false);
        expect(isRequisitesBlocker(null)).toBe(false);
    });
});
