import { describe, expect, it } from 'vitest';
import { cancelableInvoices } from '../cancelable-invoices.util';
import { makeInvoice } from './fixtures';

const general = { includeGeneral: true, alternativeIndexes: [] as number[] };

describe('cancelableInvoices', () => {
    it('берёт неоплаченный действующий счёт общего набора того же варианта', () => {
        const target = makeInvoice({ id: 'a', variantSmartId: 7 });
        const items = [target, makeInvoice({ id: 'b', variantSmartId: 8 })];
        expect(cancelableInvoices(items, 7, general)).toEqual([target]);
    });

    it('пропускает оплаченные, аннулированные, заменённые и те, что бэк не даёт аннулировать', () => {
        const items = [
            makeInvoice({ id: 'paid', status: 'paid', canCancel: false }),
            makeInvoice({ id: 'partial', status: 'partial' }),
            makeInvoice({ id: 'cancelled', status: 'cancelled' }),
            makeInvoice({ id: 'old', superseded: true }),
            makeInvoice({ id: 'locked', canCancel: false }),
        ];
        expect(cancelableInvoices(items, 7, general)).toEqual([]);
    });

    it('наборы для сравнения: только отмеченные по номеру набора', () => {
        const first = makeInvoice({ id: 'alt0', setKind: 'alternative', setIndex: 0 });
        const second = makeInvoice({ id: 'alt1', setKind: 'alternative', setIndex: 1 });
        const items = [first, second, makeInvoice({ id: 'gen' })];
        expect(cancelableInvoices(items, 7, { includeGeneral: false, alternativeIndexes: [1] })).toEqual([second]);
    });

    it('без варианта ищет среди счетов без варианта', () => {
        const orphan = makeInvoice({ id: 'x', variantSmartId: null });
        expect(cancelableInvoices([orphan, makeInvoice()], null, general)).toEqual([orphan]);
    });
});
