import { describe, expect, it } from 'vitest';
import type { DocRow, DocRowSet } from '@/modules/entities/document-payload/model/dto';
import { docSetToCompareSet } from '../doc-set-to-compare-set.util';

const docRow = (name: string, quantity: number, sum: number): DocRow =>
    ({ name, price: { quantity, sum } }) as DocRow;

describe('docSetToCompareSet', () => {
    it('все группы строк набора подряд, итог из «Итого»', () => {
        const set = {
            id: 0,
            show: false,
            rows: {
                garant: [docRow('Гарант-Офис', 1, 10000)],
                lt: [docRow('Legal Tech', 1, 3000), docRow('Пакет LT', 1, 700)],
                consalting: [],
                star: [docRow('СТАР', 2, 500)],
            },
            total: [docRow('Итого', 1, 14200)],
        } as DocRowSet;
        expect(docSetToCompareSet(set)).toEqual({
            sum: 14200,
            rows: [
                { name: 'Гарант-Офис', quantity: 1, sum: 10000 },
                { name: 'Legal Tech', quantity: 1, sum: 3000 },
                { name: 'Пакет LT', quantity: 1, sum: 700 },
                { name: 'СТАР', quantity: 2, sum: 500 },
            ],
        });
    });

    it('«Итого» нет — сумма строк', () => {
        const set = {
            id: 1,
            show: false,
            rows: { garant: [docRow('A', 1, 100), docRow('B', 1, 50)] },
            total: [],
        } as unknown as DocRowSet;
        expect(docSetToCompareSet(set).sum).toBe(150);
    });
});
