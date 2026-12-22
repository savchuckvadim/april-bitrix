import { describe, expect, it } from 'vitest';
import liveInit from '../../../catalog/lib/__fixtures__/init-v2.live.json';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import { catalogFromInitV2, catalogFromOldInit, type Catalog, type InitV2Data } from '../../../catalog';
import { defaultComposition, type Composition, type CompositionCtx } from '../../model/types';
import { compositionWeight } from '../weight';
import { BBB_INCLUDED_LIBRARIES, maximumSet } from '../maximum-set.util';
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
/** Набор «Максимума» из каталога: платные блоки без библиотек внутри bbb и отдельные ЭР */
const fullSet = (catalog: Catalog): Partial<Composition> => {
    const set = maximumSet(catalog);
    return { infoblocks: set.infoblocks, ers: set.ers, regions: [] };
};

describe('боевые данные init v2: «Максимум» по набору блоков', () => {
    it('у Максимума вес 0 и пустое наполнение, как отдаёт прод', () => {
        const maximum = live.complects.byCode['maximum']!;
        expect(maximum.weight).toBe(0);
        expect(maximum.defaults.infoblocks).toEqual([]);
    });

    it('набор: bbb внутри, его библиотеки, пакеты ЭР, бесплатные блоки, консалтинг, LT и СТАР снаружи', () => {
        const set = maximumSet(live);
        expect(set.infoblocks).toContain('bbb');
        expect(set.infoblocks).toContain('bbu');
        for (const code of [...BBB_INCLUDED_LIBRARIES, 'sprom', 'perbuh', 'praim', 'sovex', 'pkpremium', 'ltdisk', 'starpack']) {
            expect([...set.infoblocks, ...set.ers]).not.toContain(code);
        }
        expect(set.ers).toEqual(
            expect.arrayContaining(['erprov', 'ergos', 'erxs', 'erzakupki', 'erwroks', 'ertax', 'ercontracts', 'ercorp']),
        );
        expect(set.ers).not.toContain('erbuh');
    });

    it('полный набор и выбран Классик — предлагает Максимум', () => {
        const composition = compositionOf(live, 'classic', fullSet(live));
        expect(fitUniversalComplect(composition, ctxFor(live, 'classic'))?.code).toBe('maximum');
    });

    it('полный набор плюс библиотеки bbb, LT, СТАР и консалтинг — всё равно Максимум', () => {
        const extra = { ...fullSet(live) };
        const composition = compositionOf(live, 'classic', {
            ...extra,
            infoblocks: [...extra.infoblocks!, ...BBB_INCLUDED_LIBRARIES],
            erPackets: ['perbuh'],
            lt: ['ltdisk'],
            ltInPacket: ['ltsut'],
            star: true,
            consalting: 'pkpremium',
        });
        expect(fitUniversalComplect(composition, ctxFor(live, 'classic'))?.code).toBe('maximum');
    });

    it('без одной ЭР это не Максимум', () => {
        const full = fullSet(live);
        const composition = compositionOf(live, 'classic', { ...full, ers: full.ers!.slice(1) });
        expect(fitUniversalComplect(composition, ctxFor(live, 'classic'))?.code).not.toBe('maximum');
    });

    it('без одного блока набора это не Максимум', () => {
        const full = fullSet(live);
        const composition = compositionOf(live, 'classic', { ...full, infoblocks: full.infoblocks!.slice(1) });
        expect(fitUniversalComplect(composition, ctxFor(live, 'classic'))?.code).not.toBe('maximum');
    });

    it('выбран Максимум и набор полный — тишина', () => {
        const composition = compositionOf(live, 'maximum', fullSet(live));
        expect(fitUniversalComplect(composition, ctxFor(live, 'maximum'))).toBeNull();
    });

    it('выбран Максимум, набор неполный и вес не меньше самого тяжёлого обычного — тишина', () => {
        const full = fullSet(live);
        const composition = compositionOf(live, 'maximum', { ...full, ers: [] });
        expect(compositionWeight(composition, ctxFor(live, 'maximum'))).toBeGreaterThanOrEqual(12);
        expect(fitUniversalComplect(composition, ctxFor(live, 'maximum'))).toBeNull();
    });

    it('выбран Максимум, а блоков явно мало — предлагает обычный комплект по весу', () => {
        const composition = compositionOf(live, 'maximum', { infoblocks: ['rus', 'pr', 'ot'], regions: [] });
        expect(fitUniversalComplect(composition, ctxFor(live, 'maximum'))?.code).toBe('universal');
    });

    it('выбран обычный комплект, набор неполный — комплект по весу, Максимум не предлагается', () => {
        const composition = compositionOf(live, 'classic', { infoblocks: ['rus', 'pr', 'ot'], regions: [] });
        expect(fitUniversalComplect(composition, ctxFor(live, 'classic'))?.code).toBe('universal');
    });

    it('блоков нет — подсказывать нечего (счёт без наполнения)', () => {
        const composition = compositionOf(live, 'classic', { infoblocks: [], ers: [], erPackets: [] });
        expect(hasMarkedBlocks(composition)).toBe(false);
        expect(fitUniversalComplect(composition, ctxFor(live, 'classic'))).toBeNull();
    });

    it('ПРОФ-комплект подсказки не даёт', () => {
        const composition = compositionOf(live, 'buh', fullSet(live));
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
        expect(isCompositionCustomized(composition, classic, old)).toBe(true);
        expect(shouldKeepCompositionOnComplectChange(composition, classic, universal, old)).toBe(true);
    });

    it('СТАР без блоков остаётся', () => {
        const composition = compositionOf(old, 'classic', { ...empty, star: true });
        expect(shouldKeepCompositionOnComplectChange(composition, classic, universal, old)).toBe(true);
    });

    it('LT, бесплатные блоки и академия без блоков остаются', () => {
        for (const patch of [{ lt: ['ltdisk'] }, { ltInPacket: ['ltsut'] }, { freeBlocks: ['kb'] }, { academy: 'academy1' }]) {
            const composition = compositionOf(old, 'classic', { ...empty, ...patch });
            expect(shouldKeepCompositionOnComplectChange(composition, classic, universal, old)).toBe(true);
        }
    });

    it('пустой состав — наполнение нового комплекта', () => {
        const composition = compositionOf(old, 'classic', {
            ...empty, ersInPacket: [], lt: [], ltInPacket: [], freeBlocks: [], star: false,
        });
        expect(shouldKeepCompositionOnComplectChange(composition, classic, universal, old)).toBe(false);
    });

    it('всё по умолчанию прежнего комплекта — наполнение нового комплекта', () => {
        expect(shouldKeepCompositionOnComplectChange(compositionOf(old, 'classic'), classic, universal, old)).toBe(false);
    });

    it('между линейками наполнение всегда новое', () => {
        const composition = compositionOf(old, 'classic', { infoblocks: ['rus', 'pr', 'ot'] });
        expect(shouldKeepCompositionOnComplectChange(composition, classic, buh, old)).toBe(false);
        expect(
            shouldKeepCompositionOnComplectChange(compositionOf(old, 'buh', { infoblocks: ['rus'] }), buh, universal, old),
        ).toBe(false);
    });
});

describe('maximumSet: скрытые и нулевые блоки не входят', () => {
    it('блок с «Отображается = нет» и блок веса 0 в набор «Максимума» не попадают', () => {
        const base = catalogFromInitV2(liveInit as unknown as InitV2Data);
        const hidden = 'ntss';
        const zero = 'infarm';
        const catalog: Catalog = {
            ...base,
            infoblocks: {
                ...base.infoblocks,
                [hidden]: { ...base.infoblocks[hidden]!, isShowing: false },
                [zero]: { ...base.infoblocks[zero]!, weight: 0 },
            },
        };
        const set = maximumSet(catalog);
        expect(set.infoblocks).not.toContain(hidden);
        expect(set.infoblocks).not.toContain(zero);
        expect(maximumSet(base).infoblocks).toContain(hidden);
        expect(maximumSet(base).infoblocks).toContain(zero);
    });
});
