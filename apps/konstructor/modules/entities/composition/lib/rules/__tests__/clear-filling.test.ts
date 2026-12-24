import { describe, expect, it } from 'vitest';
import { maximumRussiaCatalog, maximumRussiaComplect } from '../../../../catalog/lib/__fixtures__/maximum-russia-catalog';
import type { KComplect } from '../../../../catalog';
import { defaultComposition, type Composition, type CompositionCtx } from '../../../model/types';
import { applyAction } from '../../apply';
import { defaultCompositionFor } from '../../default-composition.util';
import { clearFilling, isFillingClearable } from '../clear-filling';

const base = maximumRussiaCatalog;
// в старом init у справочников нет связи с «Доп. материалами»: здесь она как в каталоге бэка
const catalog = {
    ...base,
    infoblocks: {
        ...base.infoblocks,
        buildspec: { ...base.infoblocks['buildspec']!, children: ['buildspec_dop'] },
        buildspec_dop: {
            ...base.infoblocks['buildspec']!,
            code: 'buildspec_dop',
            name: 'Дополнительные материалы',
            weight: 0,
            parents: ['buildspec'],
        },
    },
};
const maximum = catalog.complects.byCode['maximum']!;
const ctxOf = (complect: KComplect): CompositionCtx => ({ complect, catalog, regionCode: 'stv' });

const filled = (patch: Partial<Composition> = {}): Composition => ({
    ...defaultCompositionFor(maximum, catalog, 'stv'),
    erPackets: ['perbuh'],
    ersInPacket: ['erprov'],
    lt: ['ltdisk'],
    ltInPacket: ['ltsut'],
    ltOther: [{ id: 'p1', services: ['ltsemi'], alternativeName: null }],
    ltSubtitles: { iscra: 'Искра' },
    freeBlocks: ['online1', 'online2', 'archives', 'praim'],
    star: true,
    academy: 'academy_1',
    regions: ['stv', 'msk'],
    regionsUnweighted: ['spb'],
    ...patch,
});

/** Универсальный комплект с правилами кода: флаги читаются по коду */
const universalWithFlagsOf = (code: string): KComplect => ({ ...maximum, code });

describe('«Очистить» наполнение', () => {
    it('снимает блоки, ЭР, пакеты ЭР, регионы с reg, бесплатные блоки и архивы; остальное остаётся', () => {
        const before = filled();
        const { composition, violations } = applyAction(before, { kind: 'clearFilling' }, ctxOf(maximum));
        expect(composition).toEqual({
            ...before,
            infoblocks: [],
            ers: [],
            erPackets: [],
            ersInPacket: [],
            freeBlocks: [],
            regions: [],
            regionsUnweighted: [],
        });
        expect(violations.filter(item => item.level !== 'warning')).toEqual([]);
    });

    it('«Максимум. Вся Россия»: уходят и все регионы', () => {
        const before = defaultCompositionFor(maximumRussiaComplect, catalog, 'stv');
        const after = clearFilling(before, ctxOf(maximumRussiaComplect));
        expect(after.regions).toEqual([]);
        expect(after.infoblocks).toEqual([]);
        expect(after.complectCode).toBe('maximumRussia');
    });

    it('бесплатные блоки выбранного консалтинга остаются вместе с ним, в обоих режимах', () => {
        for (const mode of ['rules', 'free'] as const) {
            const before = filled({
                mode,
                consalting: 'pkpremium',
                freeBlocks: ['bcaonsalting', 'twoconsalting', 'orallyconsalting', 'online2', 'praim'],
            });
            const after = applyAction(before, { kind: 'clearFilling' }, ctxOf(maximum)).composition;
            expect(after.consalting).toBe('pkpremium');
            expect(after.freeBlocks).toEqual(['bcaonsalting', 'twoconsalting', 'orallyconsalting']);
            expect(after.infoblocks).toEqual([]);
            expect(after.mode).toBe(mode);
        }
    });

    it('блоки noChanged не снимаются: с «Доп. материалами», а под reg остаётся регион клиента', () => {
        const build = universalWithFlagsOf('exbuild'); // noChanged: rus, buildspec
        const before = filled({ infoblocks: ['rus', 'ot', 'buildspec', 'buildspec_dop', 'reg'] });
        const result = applyAction(before, { kind: 'clearFilling' }, ctxOf(build));
        expect(result.composition.infoblocks).toEqual(['rus', 'buildspec', 'buildspec_dop']);
        expect(result.composition.regions).toEqual([]);
        expect(result.autoFixes).toHaveLength(1);

        const zak = universalWithFlagsOf('exzak'); // noChanged: rus, reg, fac, lencyc, eforms
        const withRegion = clearFilling(filled({ infoblocks: ['rus', 'reg', 'ot'], regions: ['msk', 'stv'] }), ctxOf(zak));
        expect(withRegion.infoblocks).toEqual(['rus', 'reg']);
        expect(withRegion.regions).toEqual(['stv']);
        expect(withRegion.regionsUnweighted).toEqual([]);
        // региона клиента в составе нет: остаётся первый
        const other = clearFilling(filled({ infoblocks: ['reg'], regions: ['msk'], regionsUnweighted: ['spb'] }), ctxOf(zak));
        expect([other.regions, other.regionsUnweighted]).toEqual([['msk'], []]);
    });

    it('обязательные пакеты ЭР остаются, отдельные ЭР снимаются', () => {
        const office = universalWithFlagsOf('office');
        const after = clearFilling(filled({ erPackets: ['perbuh', 'perur'], ersInPacket: ['erprov'], ers: ['ertax'] }), ctxOf(office));
        expect(after.erPackets).toEqual(['perbuh', 'perur']);
        expect(after.ersInPacket).toEqual(['erprov']);
        expect(after.ers).toEqual([]);
    });

    it('«Без правил»: noChanged и обязательные пакеты не держат, как при ручном снятии', () => {
        const before = filled({ mode: 'free', infoblocks: ['rus', 'reg', 'fac'] });
        const after = applyAction(before, { kind: 'clearFilling' }, ctxOf(universalWithFlagsOf('exzak'))).composition;
        expect(after.infoblocks).toEqual([]);
        expect(after.regions).toEqual([]);
    });

    it('чистить нечего: тот же объект состава', () => {
        const once = clearFilling(filled({ consalting: 'sovex', freeBlocks: ['bcaonsalting', 'orallyconsalting'] }), ctxOf(maximum));
        expect(clearFilling(once, ctxOf(maximum))).toBe(once);
    });

    it('ПРОФ-комплект действие не меняет', () => {
        const buh = catalog.complects.byCode['buh']!;
        const composition = defaultComposition(buh);
        expect(isFillingClearable(buh)).toBe(false);
        expect(isFillingClearable(maximum)).toBe(true);
        for (const mode of ['rules', 'free'] as const) {
            const before = { ...composition, mode };
            expect(applyAction(before, { kind: 'clearFilling' }, ctxOf(buh)).composition).toBe(before);
        }
    });
});
