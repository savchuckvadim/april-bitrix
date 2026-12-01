import { describe, expect, it } from 'vitest';
import { invoiceSummaryLine } from '../invoice-summary.util';

describe('invoiceSummaryLine', () => {
    it('номер и срок указаны', () => {
        expect(invoiceSummaryLine({ invoiceNumber: ' 112-552 ', invoiceDate: '2026-12-05' })).toBe(
            '№ 112-552 · оплатить до 05.12.2026',
        );
    });

    it('счёт без ИНН помечен', () => {
        expect(invoiceSummaryLine({ invoiceNumber: '', invoiceDate: '2026-12-05', withoutInn: true })).toBe(
            'номер присвоит нумератор · оплатить до 05.12.2026 · без проверки ИНН',
        );
    });

    it('пустой номер присвоит нумератор, пустой срок так и назван', () => {
        expect(invoiceSummaryLine({ invoiceNumber: '', invoiceDate: '' })).toBe(
            'номер присвоит нумератор · срок оплаты не указан',
        );
    });
});
