import { describe, expect, it } from 'vitest';
import { invoiceStatusView } from '../invoice-status.util';
import { makeInvoice } from './fixtures';

const norm = (text: string) => text.replace(/\s/g, ' ');

describe('invoiceStatusView', () => {
    it('выдан — «Ожидает оплаты» без пояснения', () => {
        expect(invoiceStatusView(makeInvoice({ status: 'issued' }))).toMatchObject({
            label: 'Ожидает оплаты',
            tone: 'info',
            detail: '',
        });
    });

    it('частично оплачен — «X из Y»', () => {
        const view = invoiceStatusView(makeInvoice({ status: 'partial', sum: 10000, paidSum: 4000 }));
        expect(view.label).toBe('Оплачен частично');
        expect(norm(view.detail)).toBe('4 000 ₽ из 10 000 ₽');
    });

    it('оплачен — дата оплаты', () => {
        const view = invoiceStatusView(makeInvoice({ status: 'paid', paidAt: '2026-12-20T10:00:00+03:00' }));
        expect(view).toMatchObject({ label: 'Оплачен', tone: 'success', detail: '20.12.2026' });
    });

    it('аннулирован — приглушённый тон', () => {
        expect(invoiceStatusView(makeInvoice({ status: 'cancelled' }))).toMatchObject({
            label: 'Аннулирован',
            tone: 'muted',
        });
    });
});
