import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { withIncludedConsalting } from '@/modules/entities/catalog/lib/__fixtures__/included-consalting';
import { catalogFromOldInit } from '@/modules/entities/catalog';
import { defaultCompositionFor } from '@/modules/entities/composition';
import { buildGarantRow } from '@/modules/entities/row-set';
import { buildSummaryFacts } from '../build-summary.util';

/** «Консалтинг» в «Итоге»: одна услуга; у входящей в комплект без доплаты стоит пометка. */
const catalog = withIncludedConsalting(catalogFromOldInit(oldInit), { glavbuh: ['hotline', 'sovex'] });
const nameOf = (code: string) => catalog.services.consalting.find(service => service.code === code)!.name;

const consaltingFact = (complectCode: string, consalting: string | null): string | undefined => {
    const row = buildGarantRow({
        catalog,
        regionCode: 'msk',
        withTax: false,
        key: 'general_main',
        setId: 'general',
        role: 'main',
        complectCode,
        supplyCode: 'internet_1',
        contractCode: 'internet',
        composition: { ...defaultCompositionFor(catalog.complects.byCode[complectCode]!, catalog, 'msk'), consalting },
    })!;
    return buildSummaryFacts(catalog, { regionCode: 'msk', withTax: false }, row, 0).find(
        fact => fact.label === 'Консалтинг',
    )?.value;
};

describe('«Консалтинг» в «Итоге»', () => {
    it('входящие в комплект «Советы экспертов» названы с пометкой', () => {
        expect(consaltingFact('glavbuh', null)).toBe(`${nameOf('sovex')} (в комплекте)`);
    });

    it('платный «Премиум» вытесняет входящую услугу', () => {
        expect(consaltingFact('glavbuh', 'pkpremium')).toBe(nameOf('pkpremium'));
    });

    it('без консалтинга остаётся горячая линия', () => {
        expect(consaltingFact('buh', null)).toBe('Горячая линия');
        expect(consaltingFact('buh', 'sovex')).toBe(nameOf('sovex'));
    });
});
