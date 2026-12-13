import { describe, expect, it } from 'vitest';
import type { OnecInvoiceDealRaw, OnecInvoiceRaw } from '../../model';
import { asNumber, asText, toOnecInvoiceDeal } from '../onec-invoice-normalize.util';

const rawInvoice = (over: Partial<OnecInvoiceRaw> = {}): OnecInvoiceRaw => ({
    id: 'inv-1',
    number: '112-6813',
    version: 1,
    superseded: false,
    issuedAt: '2026-12-13',
    dealId: 37898,
    sum: 50432,
    setKind: 'general',
    rows: [],
    status: 'issued',
    ...over,
});

/** Как значение реально приходит с бэка при типе `{ [key: string]: unknown } | null`. */
// значение «не того» типа, как его мог бы прислать бэк: проверка нормализатора
const loose = (value: string | number): never => value as never;

describe('asText / asNumber', () => {
    it('строки и числа проходят, пустое и чужое — null', () => {
        expect(asText('7708450296')).toBe('7708450296');
        expect(asText(245)).toBe('245');
        expect(asText('   ')).toBeNull();
        expect(asText({})).toBeNull();
        expect(asText(null)).toBeNull();
        expect(asText(undefined)).toBeNull();
    });

    it('числовая строка Decimal становится числом', () => {
        expect(asNumber(1500.5)).toBe(1500.5);
        expect(asNumber('1500.50')).toBe(1500.5);
        expect(asNumber('abc')).toBeNull();
        expect(asNumber(Number.NaN)).toBeNull();
        expect(asNumber({})).toBeNull();
    });
});

describe('toOnecInvoiceDeal', () => {
    it('приводит nullable-поля сделки и её счетов к настоящим типам', () => {
        const raw: OnecInvoiceDealRaw = {
            dealId: 37898,
            clientName: loose('ООО «Ромашка»'),
            clientInn: null,
            clientType: loose('org'),
            providerName: loose('Гарант-Сервис'),
            lastIssuedAt: '2026-12-13',
            totalSum: 50432,
            paidSum: 0,
            issuedCount: 1,
            paidCount: 0,
            invoices: [
                rawInvoice({
                    paidSum: loose('100.5'),
                    setIndex: loose(0),
                    fileUrl: loose('https://disk/file.pdf'),
                    complectTitle: null,
                }),
            ],
        };
        const deal = toOnecInvoiceDeal(raw);
        expect(deal.clientName).toBe('ООО «Ромашка»');
        expect(deal.clientInn).toBeNull();
        expect(deal.clientType).toBe('org');
        const [invoice] = deal.invoices;
        expect(invoice?.paidSum).toBe(100.5);
        expect(invoice?.setIndex).toBe(0);
        expect(invoice?.fileUrl).toBe('https://disk/file.pdf');
        expect(invoice?.complectTitle).toBeNull();
        expect(invoice?.variantSmartId).toBeNull();
    });
});
