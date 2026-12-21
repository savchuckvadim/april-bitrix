import { describe, expect, it } from 'vitest';
import liveInit from '../../../catalog/lib/__fixtures__/init-v2.live.json';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import { catalogFromInitV2, catalogFromOldInit, type Catalog, type InitV2Data } from '../../../catalog';
import { defaultComposition, type Composition, type CompositionCtx } from '../../model/types';
import {
    fitUniversalComplect,
    hasMarkedBlocks,
    isCompositionCustomized,
    shouldKeepCompositionOnComplectChange,
} from '../universal-fit';

const old = catalogFromOldInit(oldInit);
const live = catalogFromInitV2(liveInit as unknown as InitV2Data);

const ctxFor = (catalog: Catalog, code: string): CompositionCtx => ({
    complect: catalog.complects.byCode[code]!,
    catalog,
});
const compositionOf = (catalog: Catalog, code: string, patch: Partial<Composition> = {}): Composition => ({
    ...defaultComposition(catalog.complects.byCode[code]!),
    ...patch,
});
/** Все блоки каталога, ЭР и пакеты ЭР: заведомо тяжелее самого тяжёлого обычного комплекта */
const allBlocks = (catalog: Catalog): Partial<Composition> => ({
    infoblocks: Object.keys(catalog.infoblocks),
    regions: [],
});

describe('боевые данные init v2: подсказка не опирается на Максимум', () => {
    it('у Максимума вес 0 и пустое наполнение, как отдаёт прод', () => {
        const maximum = live.complects.byCode['maximum']!;
        expect(maximum.weight).toBe(0);
        expect(maximum.defaults.infoblocks).toEqual([]);
    });

    it('все блоки и выбран Максимум — подсказки нет', () => {
        const composition = compositionOf(live, 'maximum', allBlocks(live));
        expect(fitUniversalComplect(composition, ctxFor(live, 'maximum'))).toBeNull();
    });

    it('все блоки и выбран Классик — предлагает самый тяжёлый обычный, не Максимум', () => {
        const composition = compositionOf(live, 'classic', allBlocks(live));
        const heaviest = [...live.complects.universal]
            .filter(complect => complect.code !== 'maximum')
            .sort((a, b) => b.weight - a.weight)[0]!;
        const target = fitUniversalComplect(composition, ctxFor(live, 'classic'));
        expect(target?.code).toBe(heaviest.code);
        expect(target?.code).not.toBe('maximum');
    });

    it('выбран Максимум, а блоков явно мало — предлагает обычный комплект по весу', () => {
        const composition = compositionOf(live, 'maximum', { infoblocks: ['rus', 'pr', 'ot'], regions: [] });
        const target = fitUniversalComplect(composition, ctxFor(live, 'maximum'));
        expect(target?.code).toBe('universal');
    });

    it('блоков нет — подсказывать нечего (счёт без наполнения)', () => {
        const composition = compositionOf(live, 'classic', { infoblocks: [], ers: [], erPackets: [] });
        expect(hasMarkedBlocks(composition)).toBe(false);
        expect(fitUniversalComplect(composition, ctxFor(live, 'classic'))).toBeNull();
    });

    it('ПРОФ-комплект подсказки не даёт', () => {
        const composition = compositionOf(live, 'buh', allBlocks(live));
        expect(fitUniversalComplect(composition, ctxFor(live, 'buh'))).toBeNull();
    });
});

describe('нажатие на комплект на экране «Комплект»: сохранять ли состав', () => {
    const classic = old.complects.byCode['classic']!;
    const universal = old.complects.byCode['universal']!;
    const buh = old.complects.byCode['buh']!;
    const empty = { infoblocks: [], ers: [], erPackets: [] } satisfies Partial<Composition>;

    it('отмеченные блоки остаются', () => {
        const composition = compositionOf(old, 'classic', { infoblocks: ['rus', 'pr', 'ot'] });
        expect(isCompositionCustomized(composition, classic)).toBe(true);
        expect(shouldKeepCompositionOnComplectChange(composition, classic, universal)).toBe(true);
    });

    it('СТАР без блоков остаётся', () => {
        const composition = compositionOf(old, 'classic', { ...empty, star: true });
        expect(shouldKeepCompositionOnComplectChange(composition, classic, universal)).toBe(true);
    });

    it('LT, бесплатные блоки и академия без блоков остаются', () => {
        for (const patch of [{ lt: ['ltdisk'] }, { ltInPacket: ['ltsut'] }, { freeBlocks: ['kb'] }, { academy: 'academy1' }]) {
            const composition = compositionOf(old, 'classic', { ...empty, ...patch });
            expect(shouldKeepCompositionOnComplectChange(composition, classic, universal)).toBe(true);
        }
    });

    it('пустой состав — наполнение нового комплекта', () => {
        const composition = compositionOf(old, 'classic', {
            ...empty, ersInPacket: [], lt: [], ltInPacket: [], freeBlocks: [], star: false,
        });
        expect(shouldKeepCompositionOnComplectChange(composition, classic, universal)).toBe(false);
    });

    it('всё по умолчанию прежнего комплекта — наполнение нового комплекта', () => {
        expect(shouldKeepCompositionOnComplectChange(compositionOf(old, 'classic'), classic, universal)).toBe(false);
    });

    it('между линейками наполнение всегда новое', () => {
        const composition = compositionOf(old, 'classic', { infoblocks: ['rus', 'pr', 'ot'] });
        expect(shouldKeepCompositionOnComplectChange(composition, classic, buh)).toBe(false);
        expect(
            shouldKeepCompositionOnComplectChange(compositionOf(old, 'buh', { infoblocks: ['rus'] }), buh, universal),
        ).toBe(false);
    });
});
