import { describe, expect, it } from 'vitest';
import { invoiceRecipient } from '../invoice-recipient.util';
import { toInvoiceDate } from '../invoice-date.util';

const recipient = (patch: Record<string, string> = {}) => ({
    name: '',
    nameCase: '',
    inn: '',
    companyName: '',
    position: '',
    positionCase: '',
    ...patch,
});

describe('получатель счёта', () => {
    it('экран КП не открывали: умолчания сделки, ИНН из реквизита', () => {
        const result = invoiceRecipient({
            stored: null,
            defaults: recipient({ companyName: 'ООО Ромашка', inn: '111' }),
            requisiteInn: ' 7707083893 ',
        });
        expect(result).toMatchObject({ companyName: 'ООО Ромашка', inn: '7707083893' });
    });

    it('данные экрана КП в приоритете, ИНН всё равно из реквизита', () => {
        const result = invoiceRecipient({
            stored: recipient({ name: 'Иван', inn: '5' }),
            defaults: recipient({ name: 'Другой' }),
            requisiteInn: '7707083893',
        });
        expect(result).toMatchObject({ name: 'Иван', inn: '7707083893' });
    });

    it('реквизита нет: остаётся ИНН получателя', () => {
        expect(invoiceRecipient({ stored: null, defaults: recipient({ inn: '123' }), requisiteInn: null }).inn).toBe(
            '123',
        );
    });
});

describe('дата счёта', () => {
    it('ГГГГ-ММ-ДД с нулями', () => {
        expect(toInvoiceDate(new Date(2026, 0, 5))).toBe('2026-01-05');
        expect(toInvoiceDate(new Date(2026, 11, 21))).toBe('2026-12-21');
    });
});
