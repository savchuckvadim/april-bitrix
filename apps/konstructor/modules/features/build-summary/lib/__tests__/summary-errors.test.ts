import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '@/modules/entities/catalog';
import { defaultComposition } from '@/modules/entities/composition';
import { buildGarantRow, type BuildError } from '@/modules/entities/row-set';
import { buildSummaryFacts } from '../build-summary.util';
import { collapsedFacts } from '../summary-headline.util';

/** Ошибка главного товара красит своё значение в «Итоге»; ошибки других товаров — только в списке. */
const catalog = catalogFromOldInit(oldInit);
const mainRow = buildGarantRow({
    catalog,
    regionCode: 'msk',
    withTax: false,
    key: 'general_main',
    setId: 'general',
    role: 'main',
    complectCode: 'buh',
    supplyCode: 'internet_1',
    contractCode: 'internet',
    composition: { ...defaultComposition(catalog.complects.byCode['buh']!), academy: catalog.academy[0]!.code },
})!;

const errorOf = (code: string, group: BuildError['group'], isMainRow = true): BuildError => ({
    id: `row:${code}`,
    rowKey: 'row',
    code,
    group,
    message: code,
    place: isMainRow ? null : 'Набор 1',
    isMainRow,
    fixedOn: isMainRow ? 'complect' : 'prices',
    closesSteps: false,
});
const red = (errors: BuildError[]) =>
    buildSummaryFacts(catalog, { regionCode: 'msk', withTax: false }, mainRow, 1, false, errors)
        .filter(fact => fact.isError)
        .map(fact => fact.label);

describe('ошибки состава в «Итоге»', () => {
    it('ошибок нет — красного нет', () => {
        expect(red([])).toEqual([]);
    });

    it('каждая ошибка красит своё значение', () => {
        expect(red([errorOf('weight/mismatch', 'filling')])).toEqual(['Вес']);
        expect(red([errorOf('lt/invalid-packet-weight', 'lt')])).toEqual(['Legal Tech']);
        expect(red([errorOf('academy/term-mismatch', 'filling')])).toEqual(['Академия']);
    });

    it('ошибка набора для сравнения значения главного товара не красит', () => {
        expect(red([errorOf('weight/mismatch', 'filling', false)])).toEqual([]);
    });

    it('в свёрнутой сводке красное остаётся', () => {
        const facts = [{ label: 'Вес', value: '5 из 6', isError: true }, { label: 'Регион', value: 'Москва' }];
        expect(collapsedFacts(facts).map(fact => fact.label)).toEqual(['Вес']);
    });
});
