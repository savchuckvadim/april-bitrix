import { describe, expect, it } from 'vitest';
import { formatInvoiceDate } from '../invoice-date.util';
import { invoiceActionMessages } from '../invoice-action-messages.util';
import { invoiceSetLabel } from '../invoice-set-label.util';
import { dropInvoice, replaceInvoice } from '../invoice-list.util';
import {
    countVersionsByNumber,
    hasSiblingVersions,
    invoiceNumberKey,
    invoiceVersionLabel,
} from '../invoice-version.util';
import { makeInvoice } from './fixtures';

describe('подписи счёта', () => {
    it('набор: основной и «Для сравнения N» (индекс с нуля, номер с единицы)', () => {
        expect(invoiceSetLabel({ setKind: 'general', setIndex: 0 })).toBe('Основной');
        expect(invoiceSetLabel({ setKind: 'alternative', setIndex: 0 })).toBe('Для сравнения 1');
        expect(invoiceSetLabel({ setKind: 'alternative', setIndex: 2 })).toBe('Для сравнения 3');
        expect(invoiceSetLabel({ setKind: 'alternative', setIndex: null })).toBe('Для сравнения');
    });

    it('версия: метка только когда под номером их несколько', () => {
        const v1 = makeInvoice({ id: 'a', number: '120', version: 1, superseded: true });
        const v2 = makeInvoice({ id: 'b', number: '120', version: 2 });
        const alone = makeInvoice({ id: 'c', number: '121', version: 1 });
        const counts = countVersionsByNumber([v2, v1, alone]);
        expect(invoiceVersionLabel(v2, counts)).toBe('v2');
        expect(invoiceVersionLabel(v1, counts)).toBe('v1');
        expect(invoiceVersionLabel(alone, counts)).toBeNull();
    });

    it('версии считаются внутри ключа «реквизит поставщика + номер»', () => {
        const ours = makeInvoice({ id: 'a', number: '120', providerInn: '7700000001' });
        const theirs = makeInvoice({ id: 'b', number: '120', providerInn: '7700000002', version: 1 });
        const counts = countVersionsByNumber([ours, theirs]);
        expect(invoiceNumberKey(ours)).toBe('7700000001|120');
        expect(invoiceVersionLabel(ours, counts)).toBeNull();
        expect(invoiceVersionLabel(theirs, counts)).toBeNull();
        expect(invoiceNumberKey(makeInvoice({ number: '5', providerInn: null }))).toBe('|5');
    });

    it('соседние версии номера: у удаляемого счёта остались другие под тем же ключом', () => {
        const v1 = makeInvoice({ id: 'a', number: '120', version: 1, superseded: true });
        const v2 = makeInvoice({ id: 'b', number: '120', version: 2 });
        const other = makeInvoice({ id: 'c', number: '121' });
        expect(hasSiblingVersions([v2, v1, other], v2)).toBe(true);
        expect(hasSiblingVersions([v2, other], v2)).toBe(false);
        expect(hasSiblingVersions([v2, makeInvoice({ id: 'd', number: '120', providerInn: '1' })], v2)).toBe(false);
    });

    it('дата: день ISO без сдвига пояса; мусор — пусто', () => {
        expect(formatInvoiceDate('2026-12-16')).toBe('16.12.2026');
        expect(formatInvoiceDate('2026-12-16T23:30:00-05:00')).toBe('16.12.2026');
        expect(formatInvoiceDate(null)).toBe('');
        expect(formatInvoiceDate('вчера')).toBe('');
    });

    it('список: замена счёта на месте и удаление', () => {
        const a = makeInvoice({ id: 'a' });
        const b = makeInvoice({ id: 'b' });
        const updated = makeInvoice({ id: 'b', status: 'cancelled' });
        expect(replaceInvoice([a, b], updated)).toEqual([a, updated]);
        expect(replaceInvoice([a], updated)).toEqual([a]);
        expect(dropInvoice([a, b], 'a')).toEqual([b]);
    });

    it('тексты результата действий называют номер счёта', () => {
        expect(invoiceActionMessages('cancel', '120').ok).toBe('Счёт 120 аннулирован');
        expect(invoiceActionMessages('restore', '120').ok).toBe('Счёт 120 возвращён в работу');
        expect(invoiceActionMessages('remove', '120').ok).toBe('Счёт 120 удалён');
    });
});
