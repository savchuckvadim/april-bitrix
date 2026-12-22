import { describe, expect, it } from 'vitest';
import { emptyCatalog, type Catalog, type KComplect, type KInfoblock } from '../../../catalog/model/types';
import { defaultComposition, type Composition } from '../../model/types';
import {
    complectDefaultComposition,
    defaultCompositionFor,
    keptCompositionFor,
} from '../default-composition.util';
import { MAXIMUM_EXCLUDED_BLOCKS, isMaximumComplect, maximumSet } from '../maximum-set.util';
import { withClientRegion } from '../regions-edit';
import {
    fitUniversalComplect,
    isCompositionCustomized,
    shouldKeepCompositionOnComplectChange,
} from '../universal-fit';

/**
 * Наполнение «Максимума» при выборе комплекта: умолчания из БД плюс весь набор
 * (maximumSet), на маленьком каталоге. Остальные комплекты — как раньше.
 */

const block = (code: string, patch: Partial<KInfoblock> = {}): KInfoblock => ({
    code,
    name: code,
    weight: 0.5,
    groupCode: 'npa',
    groupType: 'infoblocks',
    isFree: false,
    isLa: false,
    isShowing: true,
    parents: [],
    children: [],
    description: null,
    shortDescription: null,
    descriptionForSale: null,
    ...patch,
});

const complect = (code: string, type: KComplect['type'], weight: number, defaults: Partial<KComplect['defaults']> = {}): KComplect => ({
    code,
    order: 0,
    type,
    title: code,
    fullTitle: code,
    shortTitle: code,
    weight,
    abs: null,
    color: null,
    withConsalting: false,
    withABS: false,
    withLt: false,
    withServices: false,
    withDefault: false,
    isChanging: true,
    defaults: {
        infoblocks: [],
        ers: [],
        erPackets: [],
        ersInPacket: [],
        lt: [],
        ltInPacket: [],
        freeBlocks: [],
        star: false,
        ...defaults,
    },
});

const blocks: KInfoblock[] = [
    block('rus'),
    block('reg'),
    block('lv', { weight: 1, groupCode: 'la' }),
    block('la', { weight: 1, groupCode: 'la' }),
    block('bbb', { groupCode: 'c' }),
    block('bcompany', { groupCode: 'c' }),
    block('ntss', { weight: 1, groupCode: 'sp', children: ['ntss_dop'] }),
    block('ntss_dop', { weight: 0, groupCode: 'sp', parents: ['ntss'] }),
    block('sprom', { weight: 3, groupCode: 'sp' }),
    block('buildspec', { weight: 2, groupCode: 'sp' }),
    block('online2', { weight: 0, groupCode: 'freeBlocks', groupType: 'free', isFree: true }),
    block('erprov', { groupCode: 'er', groupType: 'er', parents: ['perbuh'] }),
    block('erxs', { groupCode: 'er', groupType: 'er', parents: ['perbuh'] }),
    block('ercorp', { groupCode: 'er', groupType: 'er' }),
    block('perbuh', { weight: 1, groupCode: 'per', groupType: 'er', children: ['erprov', 'erxs'] }),
];

const universalPlus = complect('universalPlus', 'universal', 3);
// у «Максимума» в БД наполнение пустое: здесь только LT, чтобы видеть, что умолчания БД остаются
const maximum = complect('maximum', 'universal', 0, { lt: ['ltconstructor'] });
const buh = complect('buh', 'prof', 3.5, { infoblocks: ['rus', 'reg', 'bbb'], erPackets: ['perbuh'], ersInPacket: ['erprov', 'erxs'] });

const catalog: Catalog = {
    ...emptyCatalog(),
    infoblocks: Object.fromEntries(blocks.map(item => [item.code, item])),
    complects: {
        prof: [buh],
        universal: [universalPlus, maximum],
        byCode: { buh, universalPlus, maximum },
    },
};

const SET_INFOBLOCKS = ['rus', 'reg', 'lv', 'la', 'bbb', 'ntss'];
const SET_ERS = ['erprov', 'erxs', 'ercorp'];

describe('maximumSet: исключения по правилам Гаранта', () => {
    it('справочники промышленника и строителя в набор не входят', () => {
        expect(MAXIMUM_EXCLUDED_BLOCKS).toEqual(expect.arrayContaining(['sprom', 'buildspec']));
        const set = maximumSet(catalog);
        expect(set.infoblocks).not.toContain('sprom');
        expect(set.infoblocks).not.toContain('buildspec');
    });

    it('набор: платные блоки без библиотек bbb, «Доп. материалов» и бесплатных; ЭР отдельно без пакетов', () => {
        const set = maximumSet(catalog);
        expect([...set.infoblocks].sort()).toEqual([...SET_INFOBLOCKS].sort());
        expect([...set.ers].sort()).toEqual([...SET_ERS].sort());
    });

    it('«Максимум» опознаётся по флагу правил комплекта', () => {
        expect(isMaximumComplect(maximum)).toBe(true);
        expect(isMaximumComplect(universalPlus)).toBe(false);
    });
});

describe('состав «Максимума» по умолчанию', () => {
    it('умолчания из БД плюс весь набор, «Доп. материалы» со справочником, регион клиента под блоком региона', () => {
        const composition = defaultCompositionFor(maximum, catalog, 'stv');
        expect(composition.complectCode).toBe('maximum');
        expect([...composition.infoblocks].sort()).toEqual([...SET_INFOBLOCKS, 'ntss_dop'].sort());
        expect([...composition.ers].sort()).toEqual([...SET_ERS].sort());
        expect(composition.erPackets).toEqual([]);
        expect(composition.lt).toEqual(['ltconstructor']);
        expect(composition.regions).toEqual(['stv']);
    });

    it('бесплатные блоки, консалтинг и СТАР сами не добавляются', () => {
        const composition = defaultCompositionFor(maximum, catalog, 'stv');
        expect(composition.freeBlocks).toEqual([]);
        expect(composition.consalting).toBeNull();
        expect(composition.star).toBe(false);
    });

    it('остальные комплекты: умолчания из БД как раньше', () => {
        for (const item of [buh, universalPlus]) {
            expect(complectDefaultComposition(item, catalog)).toEqual(defaultComposition(item));
            expect(defaultCompositionFor(item, catalog, 'stv')).toEqual(withClientRegion(defaultComposition(item), 'stv'));
        }
    });

    it('весь набор у «Максимума» — это умолчание: менеджер ничего не менял', () => {
        const composition = defaultCompositionFor(maximum, catalog, 'stv');
        expect(isCompositionCustomized(composition, maximum, catalog)).toBe(false);
        const withoutBlock = { ...composition, infoblocks: composition.infoblocks.filter(code => code !== 'lv') };
        expect(isCompositionCustomized(withoutBlock, maximum, catalog)).toBe(true);
    });

    it('нетронутый «Максимум» при переходе на другой комплект даёт его умолчания', () => {
        const composition = defaultCompositionFor(maximum, catalog, 'stv');
        expect(shouldKeepCompositionOnComplectChange(composition, maximum, universalPlus, catalog)).toBe(false);
    });

    it('с полным набором подсказка о несоответствии молчит', () => {
        const composition = defaultCompositionFor(maximum, catalog, 'stv');
        expect(fitUniversalComplect(composition, { complect: maximum, catalog })).toBeNull();
    });
});

describe('переход на «Максимум» с сохранённым составом: объединение', () => {
    const managerComposition = (patch: Partial<Composition> = {}): Composition => ({
        ...defaultComposition(universalPlus),
        infoblocks: ['rus', 'bcompany', 'sprom'],
        erPackets: ['perbuh'],
        ersInPacket: ['erprov', 'erxs'],
        lt: ['ltdisk'],
        ltInPacket: ['ltsut'],
        freeBlocks: ['online2'],
        consalting: 'pkpremium',
        star: true,
        ...patch,
    });

    it('собранное менеджером остаётся, к нему добавляются блоки и ЭР набора', () => {
        const before = managerComposition();
        const after = keptCompositionFor(before, maximum, catalog, 'stv');
        expect(after.complectCode).toBe('maximum');
        expect([...after.infoblocks].sort()).toEqual(
            [...new Set([...before.infoblocks, ...SET_INFOBLOCKS, 'ntss_dop'])].sort(),
        );
        // ЭР пакета не дублируются отдельными: пакет остаётся, добавлена только ercorp
        expect(after.erPackets).toEqual(['perbuh']);
        expect(after.ersInPacket).toEqual(['erprov', 'erxs']);
        expect(after.ers).toEqual(['ercorp']);
        expect(after.lt).toEqual(before.lt);
        expect(after.ltInPacket).toEqual(before.ltInPacket);
        expect(after.freeBlocks).toEqual(before.freeBlocks);
        expect(after.consalting).toBe('pkpremium');
        expect(after.star).toBe(true);
        // блок региона пришёл с набором: регион клиента встаёт в состав
        expect(after.regions).toEqual(['stv']);
    });

    it('регионы, собранные менеджером, не меняются', () => {
        const before = managerComposition({ infoblocks: ['rus', 'reg'], regions: ['msk'], regionsUnweighted: ['spb'] });
        const after = keptCompositionFor(before, maximum, catalog, 'stv');
        expect(after.regions).toEqual(['msk']);
        expect(after.regionsUnweighted).toEqual(['spb']);
    });

    it('другие комплекты получают сохранённый состав как есть', () => {
        const before = managerComposition({ complectCode: 'maximum' });
        expect(keptCompositionFor(before, universalPlus, catalog, 'stv')).toEqual({
            ...before,
            complectCode: 'universalPlus',
        });
    });
});
