import { describe, expect, it } from 'vitest';
import {
    allRegionCodes,
    maximumRussiaCatalog as catalog,
    maximumRussiaComplect as russia,
    withUniversals,
} from '../../../catalog/lib/__fixtures__/maximum-russia-catalog';
import type { Catalog, KComplect } from '../../../catalog';
import { defaultComposition, type Composition } from '../../model/types';
import { hasAllRegions, withAllRegions } from '../all-regions.util';
import { defaultCompositionFor, keptCompositionFor, reselectedComplectComposition } from '../default-composition.util';
import { isMaximumComplect, isMaximumFamilyComplect, isMaximumRussiaComplect, maximumSet } from '../maximum-set.util';
import { fitUniversalComplect, shouldKeepCompositionOnComplectChange } from '../universal-fit';

/** «Максимум. Вся Россия»: набор «Максимума» и все регионы каталога */
const maximum = catalog.complects.byCode['maximum']!;
const universalPlus = catalog.complects.byCode['universalPlus']!;
/** Каталог без «Всей России»: так сейчас на проде */
const withoutRussia: Catalog = withUniversals(
    catalog,
    catalog.complects.universal.filter(complect => complect.code !== russia.code),
);
const sorted = (codes: readonly string[]) => [...codes].sort();
const fitCode = (composition: Composition, complect: KComplect, source: Catalog = catalog) =>
    fitUniversalComplect(composition, { complect, catalog: source, regionCode: 'stv' })?.code ?? null;

describe('комплекты семейства «Максимум»', () => {
    it('«Максимум» и «Вся Россия» различаются, набор у них общий', () => {
        expect([maximum, russia].map(isMaximumFamilyComplect)).toEqual([true, true]);
        expect([maximum, russia].map(isMaximumComplect)).toEqual([true, false]);
        expect([maximum, russia].map(isMaximumRussiaComplect)).toEqual([false, true]);
        expect([universalPlus].map(isMaximumFamilyComplect)).toEqual([false]);
    });
});

describe('все регионы каталога в составе', () => {
    const composition = (patch: Partial<Composition>): Composition => ({ ...defaultComposition(russia), infoblocks: [], ...patch });

    it('признак учитывает оба списка: с весом и без', () => {
        const [first, ...rest] = allRegionCodes;
        expect(hasAllRegions(composition({ regions: allRegionCodes }), catalog)).toBe(true);
        expect(hasAllRegions(composition({ regions: rest, regionsUnweighted: [first!] }), catalog)).toBe(true);
        expect(hasAllRegions(composition({ regions: rest }), catalog)).toBe(false);
        expect(hasAllRegions(composition({ regions: [...rest, 'nowhere'] }), catalog)).toBe(false);
    });

    it('пустой справочник и справочник из одного региона «всей Россией» не считаются', () => {
        const only = (codes: string[]): Catalog => {
            const items = catalog.regions.items.filter(region => codes.includes(region.code));
            return { ...catalog, regions: { items, byCode: Object.fromEntries(items.map(item => [item.code, item])) } };
        };
        expect(hasAllRegions(composition({}), only([]))).toBe(false);
        expect(hasAllRegions(composition({ regions: ['stv'] }), only(['stv']))).toBe(false);
        expect(hasAllRegions(composition({ regions: ['stv', 'msk'] }), only(['stv', 'msk']))).toBe(true);
        expect(withAllRegions(composition({}), only([]), 'stv').regions).toEqual([]);
    });

    it('добавляет недостающие: регион клиента первым, выбранные менеджером за ним, «не считать» остаётся', () => {
        const next = withAllRegions(composition({ regions: ['spb'], regionsUnweighted: ['kali'] }), catalog, 'stv');
        expect(next.regions.slice(0, 2)).toEqual(['stv', 'spb']);
        expect(next.regions).not.toContain('kali');
        expect(next.regionsUnweighted).toEqual(['kali']);
        expect(sorted([...next.regions, ...next.regionsUnweighted])).toEqual(sorted(allRegionCodes));
        expect(next.infoblocks).toContain('reg');
    });
});

describe('выбор комплекта «Максимум. Вся Россия»', () => {
    it('умолчания: весь набор «Максимума» и все регионы, регион клиента первым', () => {
        const composition = defaultCompositionFor(russia, catalog, 'stv');
        const plain = defaultCompositionFor(maximum, catalog, 'stv');
        expect(composition.complectCode).toBe('maximumRussia');
        expect(sorted(composition.infoblocks)).toEqual(sorted(plain.infoblocks));
        expect(sorted(composition.ers)).toEqual(sorted(plain.ers));
        expect(composition.regions[0]).toBe('stv');
        expect(sorted(composition.regions)).toEqual(sorted(allRegionCodes));
    });

    it('«Максимум» по-прежнему получает один регион клиента', () => {
        expect(defaultCompositionFor(maximum, catalog, 'stv').regions).toEqual(['stv']);
        expect(defaultCompositionFor(maximum, withoutRussia, 'stv').regions).toEqual(['stv']);
    });

    it('переход с собранным составом: объединение, всё собранное менеджером остаётся', () => {
        const manager: Composition = {
            ...defaultComposition(universalPlus),
            infoblocks: ['rus', 'reg', 'sprom'],
            lt: ['ltdisk'],
            consalting: 'pkpremium',
            regions: ['msk'],
            regionsUnweighted: ['spb'],
        };
        expect(shouldKeepCompositionOnComplectChange(manager, universalPlus, russia, catalog)).toBe(true);
        const kept = keptCompositionFor(manager, russia, catalog, 'stv');
        expect(kept.complectCode).toBe('maximumRussia');
        expect(kept.infoblocks).toEqual(expect.arrayContaining(['sprom', ...maximumSet(catalog).infoblocks]));
        expect(kept.lt).toEqual(['ltdisk']);
        expect(kept.consalting).toBe('pkpremium');
        expect(kept.regions.slice(0, 2)).toEqual(['stv', 'msk']);
        expect(kept.regionsUnweighted).toEqual(['spb']);
        expect(hasAllRegions(kept, catalog)).toBe(true);
    });

    it('повторное нажатие возвращает снятые блоки и регионы', () => {
        const full = defaultCompositionFor(russia, catalog, 'stv');
        const trimmed: Composition = {
            ...full,
            infoblocks: full.infoblocks.filter(code => code !== 'lv'),
            regions: ['stv'],
        };
        const reselected = reselectedComplectComposition(trimmed, russia, catalog, 'stv')!;
        expect(reselected.infoblocks).toContain('lv');
        expect(hasAllRegions(reselected, catalog)).toBe(true);
        expect(reselected.regions[0]).toBe('stv');
    });
});

describe('уход с «Максимум. Вся Россия»', () => {
    const custom: Composition = { ...defaultCompositionFor(russia, catalog, 'stv'), lt: ['ltdisk'] };

    it('все регионы поставил комплект: на другом комплекте остаётся регион клиента', () => {
        for (const target of [maximum, universalPlus]) {
            const kept = keptCompositionFor(custom, target, catalog, 'stv');
            expect(kept.regions).toEqual(['stv']);
            expect(kept.regionsUnweighted).toEqual([]);
            expect(kept.infoblocks).toContain('reg');
            expect(kept.lt).toEqual(['ltdisk']);
        }
    });

    it('перечень, который менеджер менял, переезжает как есть', () => {
        const edited: Composition = { ...custom, regions: ['stv', 'msk', 'spb'] };
        expect(keptCompositionFor(edited, maximum, catalog, 'stv').regions).toEqual(['stv', 'msk', 'spb']);
    });

    it('все регионы, отмеченные вручную в другом комплекте, не сбрасываются', () => {
        const manual: Composition = { ...custom, complectCode: 'maximum' };
        expect(hasAllRegions(keptCompositionFor(manual, universalPlus, catalog, 'stv'), catalog)).toBe(true);
    });
});

describe('подсказка соответствия', () => {
    const full = defaultCompositionFor(russia, catalog, 'stv');
    const oneRegion: Composition = { ...full, regions: ['stv'] };

    it('весь набор и все регионы: «Вся Россия»; без всех регионов: «Максимум»', () => {
        expect(fitCode(full, maximum)).toBe('maximumRussia');
        expect(fitCode(full, universalPlus)).toBe('maximumRussia');
        expect(fitCode(oneRegion, russia)).toBe('maximum');
        expect(fitCode(oneRegion, universalPlus)).toBe('maximum');
    });

    it('подходящий комплект уже выбран: подсказки нет', () => {
        expect(fitCode(full, russia)).toBeNull();
        expect(fitCode(oneRegion, maximum)).toBeNull();
    });

    it('порядок комплектов в каталоге не важен', () => {
        const reversed = withUniversals(catalog, [...catalog.complects.universal].reverse());
        expect(fitCode(full, universalPlus, reversed)).toBe('maximumRussia');
        expect(fitCode(oneRegion, universalPlus, reversed)).toBe('maximum');
    });

    it('«Всей России» в каталоге нет: как сейчас, всегда «Максимум»', () => {
        expect(fitCode(full, universalPlus, withoutRussia)).toBe('maximum');
        expect(fitCode(full, maximum, withoutRussia)).toBeNull();
    });

    it('неполный набор: «Вся Россия» в подборе по весу не участвует', () => {
        const partial: Composition = { ...defaultComposition(russia), infoblocks: ['rus', 'ot'], ers: [], erPackets: [], ersInPacket: [] };
        expect(fitCode(partial, russia)).toBe(fitCode(partial, maximum));
        expect(fitCode(partial, universalPlus)).not.toBe('maximumRussia');
    });
});
