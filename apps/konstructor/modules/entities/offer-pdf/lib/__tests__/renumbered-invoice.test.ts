import { describe, expect, it } from 'vitest';
import { renumberedInvoiceNumber } from '../renumbered-invoice.util';

describe('renumberedInvoiceNumber', () => {
    it('сервер выдал другой номер — он', () => {
        expect(renumberedInvoiceNumber({ invoiceNumber: '112-6814' }, '112-6813')).toBe('112-6814');
    });

    it('номер тот же, пустой или поля нет — null', () => {
        expect(renumberedInvoiceNumber({ invoiceNumber: '112-6813' }, ' 112-6813 ')).toBeNull();
        expect(renumberedInvoiceNumber({ invoiceNumber: '  ' }, '112-6813')).toBeNull();
        expect(renumberedInvoiceNumber({ invoiceNumber: null }, '112-6813')).toBeNull();
        expect(renumberedInvoiceNumber({}, '112-6813')).toBeNull();
    });
});
