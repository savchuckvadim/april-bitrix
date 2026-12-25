import { describe, expect, it } from 'vitest';
import {
    journalInvoiceOwner,
    journalProviderName,
    latestLiveInvoiceOf,
    providerOfInvoice,
    type JournalOwnerProvider,
} from '../journal-invoice-owner.util';
import { makeInvoice } from './fixtures';

const provider = (id: string, inn: string | null, fullname: string | null, name: string | null = null): JournalOwnerProvider => ({
    id,
    rq: { inn, fullname, name },
});

const SERVICE = provider('1', '2632000001', 'ООО «Гарант-Сервис»');
const OFFICE = provider('2', '2632000002', 'ООО «Гарант-Офис»');
/** Тот же ИНН, что у «Гарант-Офиса»: другой агент на реквизитах с другим названием */
const OFFICE_TAX = provider('3', '2632000002', 'ООО «Гарант-Офис НДС»');

describe('latestLiveInvoiceOf', () => {
    it('номер сравнивается без пробелов по краям', () => {
        const invoice = makeInvoice({ number: ' Г1-15 ', providerInn: '2632000001' });
        expect(latestLiveInvoiceOf('Г1-15  ', [invoice])).toBe(invoice);
    });

    it('пустой номер сделки или номера нет в журнале — null', () => {
        const invoices = [makeInvoice({ number: 'Г1-15' })];
        expect(latestLiveInvoiceOf('', invoices)).toBeNull();
        expect(latestLiveInvoiceOf('   ', invoices)).toBeNull();
        expect(latestLiveInvoiceOf('Г1-16', invoices)).toBeNull();
        expect(latestLiveInvoiceOf('Г1-15', [])).toBeNull();
    });

    it('несколько версий: берётся старшая', () => {
        const v1 = makeInvoice({ id: 'a', number: '120', version: 1, superseded: true, providerName: 'старое' });
        const v3 = makeInvoice({ id: 'c', number: '120', version: 3, providerName: 'новое' });
        const v2 = makeInvoice({ id: 'b', number: '120', version: 2, superseded: true });
        expect(latestLiveInvoiceOf('120', [v1, v3, v2])?.id).toBe('c');
    });

    it('аннулированная версия пропускается, даже если она старшая', () => {
        const v1 = makeInvoice({ id: 'a', number: '120', version: 1 });
        const v2 = makeInvoice({ id: 'b', number: '120', version: 2, status: 'cancelled' });
        expect(latestLiveInvoiceOf('120', [v2, v1])?.id).toBe('a');
    });

    it('все версии аннулированы — null', () => {
        const invoices = [
            makeInvoice({ id: 'a', number: '120', version: 1, status: 'cancelled' }),
            makeInvoice({ id: 'b', number: '120', version: 2, status: 'cancelled' }),
        ];
        expect(latestLiveInvoiceOf('120', invoices)).toBeNull();
    });

    it('оплаченные и частично оплаченные версии живые', () => {
        const paid = makeInvoice({ id: 'a', number: '120', version: 2, status: 'paid' });
        const partial = makeInvoice({ id: 'b', number: '121', status: 'partial' });
        expect(latestLiveInvoiceOf('120', [paid])?.id).toBe('a');
        expect(latestLiveInvoiceOf('121', [partial])?.id).toBe('b');
    });

    it('равные версии: первая в списке (журнал отдаёт свежие первыми)', () => {
        const fresh = makeInvoice({ id: 'fresh', number: '120', setKind: 'alternative', setIndex: 0 });
        const older = makeInvoice({ id: 'older', number: '120' });
        expect(latestLiveInvoiceOf('120', [fresh, older])?.id).toBe('fresh');
    });

    it('один номер у двух ИНН среди живых — неизвестно чей, null', () => {
        const invoices = [
            makeInvoice({ id: 'a', number: '15', version: 2, providerInn: '2632000001' }),
            makeInvoice({ id: 'b', number: '15', version: 1, providerInn: '2632000002' }),
        ];
        expect(latestLiveInvoiceOf('15', invoices)).toBeNull();
    });

    it('второй ИНН только у аннулированного счёта — не мешает', () => {
        const invoices = [
            makeInvoice({ id: 'a', number: '15', providerInn: '2632000001' }),
            makeInvoice({ id: 'b', number: '15', providerInn: '2632000002', status: 'cancelled' }),
        ];
        expect(latestLiveInvoiceOf('15', invoices)?.id).toBe('a');
    });
});

describe('journalProviderName', () => {
    it('как пишет бэк: полное название, без него — название реквизитов', () => {
        expect(journalProviderName({ inn: null, fullname: 'ООО «Офис»', name: 'Офис' })).toBe('ООО «Офис»');
        expect(journalProviderName({ inn: null, fullname: '', name: 'Офис' })).toBe('Офис');
        expect(journalProviderName({ inn: null, fullname: null, name: ' Офис ' })).toBe('Офис');
        expect(journalProviderName({ inn: null, fullname: null, name: null })).toBe('');
        expect(journalProviderName(null)).toBe('');
    });
});

describe('providerOfInvoice', () => {
    const providers = [SERVICE, OFFICE, OFFICE_TAX];

    it('ИНН у одного поставщика: он, название не нужно', () => {
        expect(providerOfInvoice({ providerInn: '2632000001', providerName: null }, providers)).toBe('1');
        expect(providerOfInvoice({ providerInn: ' 2632000001 ', providerName: 'совсем другое' }, providers)).toBe('1');
    });

    it('ИНН у нескольких: решает название реквизитов', () => {
        expect(providerOfInvoice({ providerInn: '2632000002', providerName: 'ООО «Гарант-Офис»' }, providers)).toBe('2');
        expect(providerOfInvoice({ providerInn: '2632000002', providerName: ' ООО «Гарант-Офис НДС» ' }, providers)).toBe('3');
    });

    it('название реквизитов без полного: сравнивается rq.name', () => {
        const byName = provider('4', '9', null, 'ИП Иванов');
        const other = provider('5', '9', 'ИП Петров');
        expect(providerOfInvoice({ providerInn: '9', providerName: 'ИП Иванов' }, [byName, other])).toBe('4');
    });

    it('полное название есть: rq.name в сравнение не идёт', () => {
        const full = provider('6', '9', 'ООО «Полное»', 'Краткое');
        const other = provider('7', '9', 'ООО «Другое»');
        expect(providerOfInvoice({ providerInn: '9', providerName: 'Краткое' }, [full, other])).toBeNull();
    });

    it('название сравнивается как есть: регистр и кавычки важны', () => {
        expect(providerOfInvoice({ providerInn: '2632000002', providerName: 'ооо "гарант-офис"' }, providers)).toBeNull();
    });

    it('ИНН у нескольких, название пустое, чужое или подходит обоим — null', () => {
        expect(providerOfInvoice({ providerInn: '2632000002', providerName: null }, providers)).toBeNull();
        expect(providerOfInvoice({ providerInn: '2632000002', providerName: '  ' }, providers)).toBeNull();
        expect(providerOfInvoice({ providerInn: '2632000002', providerName: 'ООО «Третий»' }, providers)).toBeNull();
        const twin = provider('9', '2632000002', 'ООО «Гарант-Офис»');
        expect(providerOfInvoice({ providerInn: '2632000002', providerName: 'ООО «Гарант-Офис»' }, [OFFICE, twin])).toBeNull();
    });

    it('ИНН в счёте пуст или его нет у поставщиков портала — null', () => {
        expect(providerOfInvoice({ providerInn: null, providerName: 'ООО «Гарант-Сервис»' }, providers)).toBeNull();
        expect(providerOfInvoice({ providerInn: '  ', providerName: 'ООО «Гарант-Сервис»' }, providers)).toBeNull();
        expect(providerOfInvoice({ providerInn: '7700000000', providerName: 'ООО «Гарант-Сервис»' }, providers)).toBeNull();
        expect(providerOfInvoice({ providerInn: '2632000001', providerName: null }, [])).toBeNull();
    });

    it('поставщик без реквизитов или с пустым ИНН не совпадает с пустым ИНН', () => {
        const bare: JournalOwnerProvider = { id: '10', rq: null };
        const noInn = provider('11', null, 'ООО «Без ИНН»');
        expect(providerOfInvoice({ providerInn: '', providerName: 'ООО «Без ИНН»' }, [bare, noInn])).toBeNull();
        expect(providerOfInvoice({ providerInn: '2632000001', providerName: null }, [bare, noInn, SERVICE])).toBe('1');
    });
});

describe('journalInvoiceOwner', () => {
    const providers = [SERVICE, OFFICE, OFFICE_TAX];

    it('номер сделки → поставщик последней живой версии', () => {
        const invoices = [
            makeInvoice({ id: 'b', number: 'Г2-7', version: 2, providerInn: '2632000002', providerName: 'ООО «Гарант-Офис НДС»' }),
            makeInvoice({ id: 'a', number: 'Г2-7', version: 1, superseded: true, providerInn: '2632000002', providerName: 'ООО «Гарант-Офис»' }),
            makeInvoice({ id: 'c', number: 'Г1-15', providerInn: '2632000001' }),
        ];
        expect(journalInvoiceOwner('Г2-7', invoices, providers)).toBe('3');
        expect(journalInvoiceOwner(' Г1-15 ', invoices, providers)).toBe('1');
    });

    it('номера нет, он аннулирован или поставщик не опознан — null', () => {
        const invoices = [
            makeInvoice({ number: 'Г1-15', status: 'cancelled', providerInn: '2632000001' }),
            makeInvoice({ number: 'Г2-7', providerInn: '2632000002', providerName: null }),
        ];
        expect(journalInvoiceOwner('', invoices, providers)).toBeNull();
        expect(journalInvoiceOwner('Г3-1', invoices, providers)).toBeNull();
        expect(journalInvoiceOwner('Г1-15', invoices, providers)).toBeNull();
        expect(journalInvoiceOwner('Г2-7', invoices, providers)).toBeNull();
    });
});
