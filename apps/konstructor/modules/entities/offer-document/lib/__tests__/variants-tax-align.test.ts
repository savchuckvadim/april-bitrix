import { describe, expect, it } from 'vitest';
import { defaultComposition } from '../../../composition';
import { buildGarantRow, createSet, upsertRow, type RowSet } from '../../../row-set';
import { serializeV2 } from '../../../snapshot';
import { buildVariantEntries } from '../build-variants-payload';
import { recordOf, variantCatalog, variantItems } from '../__fixtures__/variant-records';

/** Цены неоткрытых вариантов выравниваются на налог текущего поставщика, когда запись его помнит. */
const taxedSet = (withTax: boolean): RowSet =>
    upsertRow(createSet('general', 'general'), {
        ...buildGarantRow({
            catalog: variantCatalog,
            regionCode: 'stv',
            withTax,
            key: 'v1',
            setId: 'general',
            role: 'main',
            complectCode: 'classic',
            supplyCode: 'internet_5',
            contractCode: 'abonYear',
        })!,
        composition: defaultComposition(variantCatalog.complects.byCode['classic']!),
    });

const rowsOf = (withTax: boolean, savedWithTax: boolean | null): string =>
    JSON.stringify(
        serializeV2({
            state: {
                regionCode: 'stv',
                contractCode: 'abonYear',
                supplyCode: 'internet_5',
                general: taxedSet(withTax),
                alternative: [],
                templateId: null,
                rqId: null,
                pdf: null,
                withTax: savedWithTax,
            },
            dealId: 1,
            domain: 'd',
            userId: 1,
            savedAt: '2026-12-21T00:00:00.000Z',
        }),
    );

const basePrice = (providerWithTax: boolean | null, rows: string): number =>
    buildVariantEntries({
        catalog: variantCatalog,
        participants: [recordOf(1, 101, 'classic', rows)],
        items: variantItems,
        openVariantSmartId: null,
        live: { general: taxedSet(false), alternative: [] },
        providerWithTax,
    }).entries[0]!.general.rows[0]!.price.base;

describe('налог в неоткрытых вариантах документа', () => {
    const plain = taxedSet(false).rows[0]!.price.base;
    const taxed = taxedSet(true).rows[0]!.price.base;

    it('запись с налогом, поставщик без налога: цена без налога', () => {
        expect(basePrice(false, rowsOf(true, true))).toBe(plain);
    });
    it('запись без налога, поставщик с налогом: цена с налогом, один раз', () => {
        expect(basePrice(true, rowsOf(false, false))).toBe(taxed);
    });
    it('налоги совпали: цена как в записи', () => {
        expect(basePrice(true, rowsOf(true, true))).toBe(taxed);
    });
    it('открытый вариант берётся из живых строк и не выравнивается', () => {
        const live = taxedSet(true);
        const { entries } = buildVariantEntries({
            catalog: variantCatalog,
            participants: [recordOf(1, 101, 'classic', rowsOf(false, false))],
            items: variantItems,
            openVariantSmartId: 101,
            live: { general: live, alternative: [] },
            providerWithTax: false,
        });
        expect(entries[0]!.general).toBe(live);
    });

    it('у записи нет признака или нет поставщика: цена как в записи', () => {
        expect(basePrice(false, rowsOf(true, null))).toBe(taxed);
        expect(basePrice(null, rowsOf(true, true))).toBe(taxed);
    });
});
