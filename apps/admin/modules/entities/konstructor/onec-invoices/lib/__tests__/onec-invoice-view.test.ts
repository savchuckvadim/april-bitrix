import { describe, expect, it } from 'vitest';
import { ONEC_INVOICES_PAGE_SIZE } from '../../consts/onec-invoices.consts';
import type { OnecInvoice, OnecInvoiceDeal } from '../../model';
import { formatDay, formatRub } from '../format.util';
import { clientTypeLabel } from '../onec-invoice-labels';
import {
    dealClientLine,
    hasInvoicesFilter,
    invoiceSetLabel,
    orderInvoiceVersions,
    parseDealId,
    toDealView,
    toInvoicesQuery,
} from '../onec-invoice-view.util';

const invoice = (over: Partial<OnecInvoice> = {}): OnecInvoice => ({
    id: 'inv',
    number: '100',
    version: 1,
    superseded: false,
    issuedAt: '2026-12-13',
    dealId: 1,
    sum: 1000,
    setKind: 'general',
    rows: [],
    status: 'issued',
    variantSmartId: null,
    providerName: null,
    providerInn: null,
    clientInn: null,
    clientName: null,
    clientType: null,
    setIndex: null,
    complectTitle: null,
    contractType: null,
    supplyTitle: null,
    fileUrl: null,
    paidAt: null,
    paidSum: null,
    ...over,
});

const deal = (over: Partial<OnecInvoiceDeal> = {}): OnecInvoiceDeal => ({
    dealId: 37898,
    clientName: null,
    clientInn: null,
    clientType: null,
    providerName: null,
    lastIssuedAt: '2026-12-13',
    totalSum: 0,
    paidSum: 0,
    issuedCount: 0,
    paidCount: 0,
    invoices: [],
    ...over,
});

/** Пробелы разрядов у Intl бывают неразрывными — сравниваем без них. */
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('toInvoicesQuery', () => {
    it('пустые и пробельные значения в запрос не уходят', () => {
        expect(toInvoicesQuery(7, { number: '  ', inn: '', dealId: ' ' }, 2)).toEqual({
            portalId: 7,
            page: 2,
            pageSize: ONEC_INVOICES_PAGE_SIZE,
        });
    });

    it('все фильтры ручки: обрезка, сделка числом, даты и тип как есть', () => {
        expect(
            toInvoicesQuery(
                7,
                {
                    status: 'partial',
                    number: ' 112-6813 ',
                    inn: ' 7708450296',
                    dealId: '37898',
                    clientType: 'org',
                    from: '2026-12-01',
                    to: '2026-12-31',
                },
                1,
            ),
        ).toEqual({
            portalId: 7,
            page: 1,
            pageSize: ONEC_INVOICES_PAGE_SIZE,
            status: 'partial',
            number: '112-6813',
            inn: '7708450296',
            dealId: 37898,
            clientType: 'org',
            from: '2026-12-01',
            to: '2026-12-31',
        });
    });
});

describe('parseDealId / hasInvoicesFilter', () => {
    it('только целое больше нуля', () => {
        expect(parseDealId('42')).toBe(42);
        expect(parseDealId('0')).toBeUndefined();
        expect(parseDealId('4.2')).toBeUndefined();
        expect(parseDealId('abc')).toBeUndefined();
        expect(parseDealId(undefined)).toBeUndefined();
    });

    it('пробельный фильтр за заданный не считается', () => {
        expect(hasInvoicesFilter({})).toBe(false);
        expect(hasInvoicesFilter({ number: '  ' })).toBe(false);
        expect(hasInvoicesFilter({ status: 'paid' })).toBe(true);
    });
});

describe('orderInvoiceVersions', () => {
    it('версии номера подряд, новая сверху, номера в порядке первого появления', () => {
        const ordered = orderInvoiceVersions([
            invoice({ id: 'a1', number: 'A', version: 1 }),
            invoice({ id: 'b1', number: 'B', version: 1 }),
            invoice({ id: 'a2', number: 'A', version: 2 }),
        ]);
        expect(ordered.map(item => item.id)).toEqual(['a2', 'a1', 'b1']);
    });
});

describe('invoiceSetLabel', () => {
    it('вид набора, его номер с единицы и вариант', () => {
        expect(invoiceSetLabel(invoice())).toBe('Общий набор');
        expect(invoiceSetLabel(invoice({ setKind: 'alternative', setIndex: 1, variantSmartId: 55 }))).toBe(
            'Набор для сравнения № 2 · вариант 55',
        );
    });
});

describe('dealClientLine / clientTypeLabel', () => {
    it('собирает известное, тип клиента подписан', () => {
        expect(
            dealClientLine(
                deal({ clientName: 'ООО «Ромашка»', clientInn: '7708450296', clientType: 'org', providerName: 'Гарант' }),
            ),
        ).toBe('ООО «Ромашка» · ИНН 7708450296 · Организация · поставщик: Гарант');
        expect(dealClientLine(deal())).toBe('Клиент не указан');
        expect(dealClientLine(deal({ clientName: '' }))).toBe('Клиент не указан');
    });

    it('незнакомый тип клиента показывается как есть', () => {
        expect(clientTypeLabel('ip')).toBe('ИП');
        expect(clientTypeLabel('alien')).toBe('alien');
        expect(clientTypeLabel(null)).toBeNull();
    });
});

describe('toDealView', () => {
    it('итоги сделки и строки в порядке версий', () => {
        const view = toDealView(
            deal({
                totalSum: 1500,
                paidSum: 500,
                issuedCount: 2,
                paidCount: 1,
                invoices: [
                    invoice({ id: 'v1', number: 'A', version: 1, superseded: true }),
                    invoice({ id: 'v2', number: 'A', version: 2, paidSum: 500, paidAt: '2026-12-14', status: 'partial' }),
                ],
            }),
        );
        expect(view.title).toBe('Сделка 37898');
        expect(view.counts).toBe('2 / 1');
        expect(plain(view.sum)).toBe('1 500,00 ₽');
        expect(view.rows.map(row => [row.id, row.version, row.superseded])).toEqual([
            ['v2', 'v2', false],
            ['v1', 'v1', true],
        ]);
        expect(view.rows[0]?.paidAt).toBe('14.12.2026');
        expect(view.rows[1]?.paidSum).toBe('—');
    });

    it('пустые строки с бэка показываются прочерком', () => {
        const [row] = toDealView(
            deal({ invoices: [invoice({ complectTitle: '', providerName: '', providerInn: '', fileUrl: '' })] }),
        ).rows;
        expect(row).toMatchObject({ complect: '—', provider: '—', providerInn: null, fileUrl: null });
    });
});

describe('formatDay / formatRub', () => {
    it('день без перевода через Date, пусто — прочерк', () => {
        expect(formatDay('2026-12-13')).toBe('13.12.2026');
        expect(formatDay('2026-12-13T23:30:00.000Z')).toBe('13.12.2026');
        expect(formatDay(null)).toBe('—');
        expect(formatDay('вчера')).toBe('вчера');
    });

    it('рубли с копейками', () => {
        expect(plain(formatRub(50432))).toBe('50 432,00 ₽');
        expect(formatRub(null)).toBe('—');
    });
});
