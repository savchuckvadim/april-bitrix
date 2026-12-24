import { describe, expect, it } from 'vitest';
import { invoiceConfirmText, planInvoiceRequest } from '../invoice-confirm.util';
import { invoiceComplectText, safeInvoiceFileUrl, toInvoiceRowModel } from '../invoice-row-model.util';
import { variantGroupTitle } from '../variant-group-title.util';
import { makeInvoice } from '@/modules/entities/deal-invoice/lib/__tests__/fixtures';
import type { Provider } from '@/modules/entities/provider';

describe('toInvoiceRowModel', () => {
    it('собирает подписи строки: номер, версия, дата, набор, комплект, сумма, статус', () => {
        const invoice = makeInvoice({
            number: '120',
            version: 2,
            setKind: 'alternative',
            setIndex: 1,
            status: 'partial',
            sum: 10000,
            paidSum: 2500,
        });
        const model = toInvoiceRowModel({
            invoice,
            versionCounts: new Map([['|120', 2]]),
            freshness: 'differs',
            providers: [],
        });
        expect(model).toMatchObject({
            number: '120',
            versionLabel: 'v2',
            isSuperseded: false,
            issuedText: '16.12.2026',
            setLabel: 'Для сравнения 2',
            complectText: 'Гарант-Офис · Интернет 1 ОД',
            freshness: 'differs',
            fileUrl: 'https://example.test/invoice.pdf',
        });
        expect(model.status.label).toBe('Оплачен частично');
    });

    it('заменённая версия помечена, пустая ссылка на файл — null, комплект без поставки', () => {
        const model = toInvoiceRowModel({
            invoice: makeInvoice({ superseded: true, fileUrl: '  ', supplyTitle: null }),
            versionCounts: new Map(),
            freshness: 'unknown',
            providers: [],
        });
        expect(model.isSuperseded).toBe(true);
        expect(model.fileUrl).toBeNull();
        expect(model.versionLabel).toBeNull();
        expect(model.complectText).toBe('Гарант-Офис');
        expect(invoiceComplectText({ complectTitle: null, supplyTitle: null })).toBe('');
    });

    it('поставщик и налог: название из счёта, налог по поставщику портала; без поставщика — пусто', () => {
        const providers = [{ id: '1', name: 'Гарант-Сервис', withTax: true, rq: { inn: '3808000001' } }] as unknown as Provider[];
        const model = toInvoiceRowModel({
            invoice: makeInvoice({ providerName: 'Гарант-Сервис', providerInn: '3808000001', contractType: 'abon' }),
            versionCounts: new Map(),
            freshness: 'current',
            providers,
        });
        expect(model.providerName).toBe('Гарант-Сервис');
        expect(model.taxLabel).toBe('с налогом');

        const bare = toInvoiceRowModel({ invoice: makeInvoice(), versionCounts: new Map(), freshness: 'current', providers });
        expect(bare.providerName).toBeNull();
        expect(bare.taxLabel).toBeNull();
    });
});

describe('invoiceConfirmText', () => {
    it('аннулирование: счёт остаётся, оплата из 1С перестаёт находиться; удаление необратимо', () => {
        const invoice = makeInvoice({ number: '120' });
        const cancel = invoiceConfirmText({ action: 'cancel', invoice });
        expect(cancel.title).toBe('Аннулировать счёт 120?');
        expect(cancel.description).toContain('останется в списке');
        expect(cancel.description).toContain('Оплаты из 1С к нему больше не привяжутся');
        expect(cancel.destructive).toBe(false);
        const remove = invoiceConfirmText({ action: 'remove', invoice });
        expect(remove.description).toContain('без следа');
        expect(remove.destructive).toBe(true);
    });
});

describe('variantGroupTitle', () => {
    it('общее правило: заголовок элемента смарта, иначе «Вариант» с номером элемента', () => {
        const items = [{ id: 7, title: ' Гарант-Офис · Интернет ', stageId: 'x' }];
        expect(variantGroupTitle(7, items)).toBe('Гарант-Офис · Интернет');
        expect(variantGroupTitle(5, items)).toBe('Вариант 5');
    });
});

describe('safeInvoiceFileUrl', () => {
    it('только http и https', () => {
        expect(safeInvoiceFileUrl(' https://example.test/a.pdf ')).toBe('https://example.test/a.pdf');
        expect(safeInvoiceFileUrl('http://example.test/a.pdf')).toBe('http://example.test/a.pdf');
        expect(safeInvoiceFileUrl('javascript:alert(1)')).toBeNull();
        expect(safeInvoiceFileUrl('data:text/html,x')).toBeNull();
        expect(safeInvoiceFileUrl('/relative/path')).toBeNull();
        expect(safeInvoiceFileUrl(null)).toBeNull();
    });
});

describe('planInvoiceRequest', () => {
    const invoice = makeInvoice();
    it('«Вернуть в работу» идёт сразу, без окна', () => {
        expect(planInvoiceRequest('restore', invoice)).toEqual({ type: 'run', action: 'restore', invoice });
    });

    it('аннулирование и удаление сначала просят подтверждение и сами не выполняются', () => {
        expect(planInvoiceRequest('cancel', invoice)).toEqual({
            type: 'confirm',
            confirm: { action: 'cancel', invoice },
        });
        expect(planInvoiceRequest('remove', invoice)).toEqual({
            type: 'confirm',
            confirm: { action: 'remove', invoice },
        });
    });
});
