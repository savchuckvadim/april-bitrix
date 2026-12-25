import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit, type Catalog } from '@/modules/entities/catalog';
import { checkComplectWeight, defaultCompositionFor } from '@/modules/entities/composition';
import { buildGarantRow, type KRow } from '@/modules/entities/row-set';
import { buildSummaryFacts } from '../build-summary.util';

/**
 * «Вес» в «Итоге»: у ПРОФ набранный вес стоит против эталона комплекта, у
 * универсальной линейки эталона нет (у «Максимума» он 0), виден только набранный.
 */
const base = catalogFromOldInit(oldInit);
const context = { regionCode: 'msk', withTax: false };

/** «Максимум», как он заведён на проде: эталон веса 0. */
const maximum = { ...base.complects.byCode['maximum']!, weight: 0 };
const catalog: Catalog = {
    ...base,
    complects: { ...base.complects, byCode: { ...base.complects.byCode, maximum } },
};

const mainRow = (complectCode: string): KRow => {
    const complect = catalog.complects.byCode[complectCode]!;
    const row = buildGarantRow({
        catalog,
        regionCode: 'msk',
        withTax: false,
        key: 'general_main',
        setId: 'general',
        role: 'main',
        complectCode: 'buh',
        supplyCode: 'internet_1',
        contractCode: 'internet',
    })!;
    // сводке нужны только комплект и наполнение строки: цена универсальной линейки здесь ни при чём
    return {
        ...row,
        refs: { ...row.refs, complectCode },
        composition: defaultCompositionFor(complect, catalog, 'msk'),
    };
};

const weightOf = (row: KRow): number =>
    checkComplectWeight(row.composition!, {
        complect: catalog.complects.byCode[row.refs.complectCode!]!,
        catalog,
        regionCode: 'msk',
    }).weight;

const weightFact = (row: KRow): string | undefined =>
    buildSummaryFacts(catalog, context, row, 0).find(fact => fact.label === 'Вес')?.value;

describe('«Вес» в «Итоге»', () => {
    it('ПРОФ: набранный вес из эталона комплекта', () => {
        const row = mainRow('buh');
        const expected = catalog.complects.byCode['buh']!.weight;
        expect(expected).toBeGreaterThan(0);
        expect(weightFact(row)).toBe(`${weightOf(row)} из ${expected}`);
    });

    it('«Максимум» с эталоном 0: только набранный вес, «из 0» нет', () => {
        const row = mainRow('maximum');
        expect(weightOf(row)).toBeGreaterThan(0);
        expect(weightFact(row)).toBe(String(weightOf(row)));
    });

    it.each(base.complects.universal.map(complect => complect.code))(
        'универсальная линейка, комплект %s: эталона в значении нет',
        complectCode => {
            const row = mainRow(complectCode);
            expect(weightFact(row)).toBe(String(weightOf(row)));
            expect(weightFact(row)).not.toContain('из');
        },
    );
});
