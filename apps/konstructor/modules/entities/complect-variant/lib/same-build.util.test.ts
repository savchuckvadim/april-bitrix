import { describe, expect, it } from 'vitest';
import type { KRow, RowSet } from '../../row-set/model/types';
import { isSameBuild, type BuildLike } from './same-build.util';

const row = (current: number, key = 'k1'): KRow => ({
    key,
    setId: 'general',
    role: 'main',
    productType: 'garant',
    refs: { complectCode: 'office', supplyCode: 'internet_1', contractCode: '12' },
    names: { name: 'Гарант-Офис', shortName: 'Офис', alternativeName: null },
    price: {
        base: 100,
        current,
        quantity: 1,
        month: current,
        sum: current,
        measure: { id: 1, code: 1, name: 'Месяц', type: 12 },
        discount: { percent: 1, amount: 0, current: 'percent' },
    },
});

const set = (rows: KRow[]): RowSet => ({
    id: 'general',
    kind: 'general',
    rows,
    collapsed: false,
});

const build = (current = 100, regionCode: string | null = '77'): BuildLike => ({
    regionCode,
    general: set([row(current)]),
    alternative: [],
});

describe('isSameBuild', () => {
    it('те же регион и строки — сборки совпадают, ключи строк не важны', () => {
        const other = build();
        other.general = set([row(100, 'другой-ключ')]);
        expect(isSameBuild(build(), other)).toBe(true);
    });

    it('другая цена или регион — не совпадают', () => {
        expect(isSameBuild(build(100), build(90))).toBe(false);
        expect(isSameBuild(build(100, '77'), build(100, '78'))).toBe(false);
    });

    it('набор для сравнения делает сборки разными', () => {
        const withAlt = build();
        withAlt.alternative = [{ ...set([row(100, 'a')]), id: 'alt', kind: 'alternative' }];
        expect(isSameBuild(build(), withAlt)).toBe(false);
    });

    it('порядок полей в наполнении не влияет', () => {
        const left = build();
        const right = build();
        const leftRow = left.general.rows[0]!;
        const rightRow = right.general.rows[0]!;
        leftRow.composition = { a: 1, b: 2 } as unknown as KRow['composition'];
        rightRow.composition = { b: 2, a: 1 } as unknown as KRow['composition'];
        expect(isSameBuild(left, right)).toBe(true);
    });
});
