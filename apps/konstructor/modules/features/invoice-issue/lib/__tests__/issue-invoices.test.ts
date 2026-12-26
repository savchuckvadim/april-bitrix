import { describe, expect, it } from 'vitest';
import type { BuildLike } from '@/modules/entities/complect-variant';
import type { DealInvoice } from '@/modules/entities/deal-invoice';
import { makeInvoice } from '@/modules/entities/deal-invoice/lib/__tests__/fixtures';
import type { InvoiceFreshness } from '@/modules/entities/deal-invoice/lib/is-invoice-current.util';
import { mainSetOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import type { RowSet } from '@/modules/entities/row-set';
import {
    isAlternativeOrderKept,
    isChosenCompositionChanged,
    issueCancelCandidates,
    touchedUnpaidInvoices,
    type VariantInvoicesInput,
} from '../issue-invoices.util';

const VARIANT = 7;
const alt = (id: string, complect: string): RowSet => ({ ...mainSetOf(`${id}-row`, complect), id, kind: 'alternative' });

/** Сверка по составу задаётся тестом: id счёта → итог сравнения с живым набором. */
const journalOf = (
    invoices: DealInvoice[],
    freshness: Record<string, InvoiceFreshness>,
    isOrderKept = true,
): VariantInvoicesInput => ({
    invoices,
    variantSmartId: VARIANT,
    freshnessOf: invoice => freshness[invoice.id] ?? 'unknown',
    isOrderKept,
});

const generalOnly = { includeGeneral: true, alternativeIndexes: [] };

describe('порядок наборов для сравнения в форме', () => {
    const live = [alt('a', 'buh'), alt('b', 'buh')];

    it('не трогали или добавили в конец — номера в журнале указывают на свои наборы', () => {
        expect(isAlternativeOrderKept(['a', 'b'], live)).toBe(true);
        expect(isAlternativeOrderKept(['a'], live)).toBe(true);
        expect(isAlternativeOrderKept(null, live)).toBe(true);
    });

    it('удалили или переставили — номера сдвинулись', () => {
        expect(isAlternativeOrderKept(['a', 'b'], [live[1]!])).toBe(false);
        expect(isAlternativeOrderKept(['b', 'a'], live)).toBe(false);
        expect(isAlternativeOrderKept(['a', 'b', 'c'], live)).toBe(false);
    });
});

describe('состав отмеченных наборов против прежнего счёта варианта (номер при «Изменить текущий»)', () => {
    it('правили отмеченный набор — состав другой, прежний номер занят', () => {
        const journal = journalOf([makeInvoice({ id: 'g' })], { g: 'differs' });
        expect(isChosenCompositionChanged({ ...journal, selection: generalOnly })).toBe(true);
    });

    it('правили неотмеченный набор — состав счёта тот же, номер прежний', () => {
        const journal = journalOf(
            [makeInvoice({ id: 'g' }), makeInvoice({ id: 'a0', setKind: 'alternative', setIndex: 0 })],
            { g: 'current', a0: 'differs' },
        );
        expect(isChosenCompositionChanged({ ...journal, selection: generalOnly })).toBe(false);
    });

    it('сверить нельзя (нет каталога) или набор для сравнения сдвинулся — считаем, что состав другой', () => {
        expect(isChosenCompositionChanged({ ...journalOf([makeInvoice({ id: 'g' })], {}), selection: generalOnly })).toBe(
            true,
        );
        const shifted = journalOf([makeInvoice({ id: 'a0', setKind: 'alternative', setIndex: 0 })], { a0: 'current' }, false);
        expect(
            isChosenCompositionChanged({ ...shifted, selection: { includeGeneral: false, alternativeIndexes: [0] } }),
        ).toBe(true);
    });

    it('аннулированный счёт номер тоже держит; заменённая версия и другой вариант не в счёт', () => {
        const journal = journalOf(
            [
                makeInvoice({ id: 'old', superseded: true }),
                makeInvoice({ id: 'other', variantSmartId: 8 }),
                makeInvoice({ id: 'cancelled', status: 'cancelled' }),
            ],
            { old: 'differs', other: 'differs', cancelled: 'differs' },
        );
        expect(isChosenCompositionChanged({ ...journal, selection: generalOnly })).toBe(true);
        expect(
            isChosenCompositionChanged({
                ...journal,
                invoices: journal.invoices.filter(item => item.id !== 'cancelled'),
                selection: generalOnly,
            }),
        ).toBe(false);
    });

    it('у варианта нет счетов — номер прежний', () => {
        expect(isChosenCompositionChanged({ ...journalOf([], {}), selection: generalOnly })).toBe(false);
    });
});

describe('прежние счета к аннулированию', () => {
    it('счёт с тем же составом не предлагается: выдача вернёт его же', () => {
        const journal = journalOf([makeInvoice({ id: 'same' }), makeInvoice({ id: 'stale', number: '121' })], {
            same: 'current',
            stale: 'differs',
        });
        expect(issueCancelCandidates({ ...journal, selection: generalOnly }).map(item => item.id)).toEqual(['stale']);
    });

    it('наборы для сравнения удалили или переставили — их счета не предлагаются, основной блок предлагается', () => {
        const invoices = [makeInvoice({ id: 'g' }), makeInvoice({ id: 'a1', setKind: 'alternative', setIndex: 1 })];
        const selection = { includeGeneral: true, alternativeIndexes: [1] };
        expect(issueCancelCandidates({ ...journalOf(invoices, { g: 'differs', a1: 'differs' }), selection }).map(item => item.id)).toEqual(
            ['g', 'a1'],
        );
        expect(
            issueCancelCandidates({ ...journalOf(invoices, { g: 'differs', a1: 'differs' }, false), selection }).map(item => item.id),
        ).toEqual(['g']);
    });

    it('оплаченные и неотмеченные наборы не предлагаются (cancelableInvoices)', () => {
        const journal = journalOf(
            [makeInvoice({ id: 'paid', status: 'paid', canCancel: false }), makeInvoice({ id: 'a0', setKind: 'alternative', setIndex: 0 })],
            { paid: 'differs', a0: 'differs' },
        );
        expect(issueCancelCandidates({ ...journal, selection: generalOnly })).toEqual([]);
    });
});

describe('строка у кнопок выбора: неоплаченные счета затронутых наборов', () => {
    const base: BuildLike = { regionCode: 'stv', general: mainSetOf('g', 'buh'), alternative: [alt('a', 'buh')] };
    const editedGeneral: BuildLike = { ...base, general: mainSetOf('g', 'ur') };
    const editedAlternative: BuildLike = { ...base, alternative: [alt('a', 'ur')] };
    const invoices = [
        makeInvoice({ id: 'g', number: '120' }),
        makeInvoice({ id: 'a0', number: '121', setKind: 'alternative', setIndex: 0 }),
        makeInvoice({ id: 'paid', number: '119', status: 'paid' }),
        makeInvoice({ id: 'partial', number: '118', status: 'partial' }),
    ];
    const allDiffer = { g: 'differs', a0: 'differs', paid: 'differs', partial: 'differs' } as const;
    const numbersOf = (live: BuildLike, freshness: Record<string, InvoiceFreshness> = allDiffer, isOrderKept = true) =>
        touchedUnpaidInvoices({ ...journalOf(invoices, freshness, isOrderKept), base, live }).map(item => item.number);

    it('правили основной блок — только его неоплаченный счёт; оплаченные не входят', () => {
        expect(numbersOf(editedGeneral)).toEqual(['120']);
    });

    it('правили набор для сравнения — только его счёт', () => {
        expect(numbersOf(editedAlternative)).toEqual(['121']);
    });

    it('сменили регион — затронуты все наборы', () => {
        expect(numbersOf({ ...base, regionCode: 'msk' })).toEqual(['120', '121']);
    });

    it('правка вернула набор к составу счёта — пометки не будет, строки нет', () => {
        expect(numbersOf(editedGeneral, { ...allDiffer, g: 'current' })).toEqual([]);
    });

    it('наборы для сравнения удалили или переставили — их счета все в строке', () => {
        expect(numbersOf(editedGeneral, allDiffer, false)).toEqual(['120', '121']);
    });
});
