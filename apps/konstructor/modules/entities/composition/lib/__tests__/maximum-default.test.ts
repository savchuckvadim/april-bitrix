import { describe, expect, it } from 'vitest';
import { emptyCatalog, type Catalog, type KComplect, type KInfoblock } from '../../../catalog/model/types';
import { defaultComposition, type Composition } from '../../model/types';
import { applyAction } from '../apply';
import {
    complectDefaultComposition,
    defaultCompositionFor,
    keptCompositionFor,
    reselectedComplectComposition,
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
        consalting: [],
        ...defaults,
    },
});

const blocks: KInfoblock[] = [
    block('rus'),
    block('reg'),
    block('lv', { weight: 1, groupCode: 'la' }),
    block('la', { weight: 1, groupCode: 'la' }),
    block('lgeneral', { weight: 1, groupCode: 'la' }),
    block('bbb', { groupCode: 'c' }),
    block('bcompany', { groupCode: 'c' }),
    block('ntss', { weight: 1, groupCode: 'sp', children: ['ntss_dop'] }),
    block('ntss_dop', { weight: 0, groupCode: 'sp', parents: ['ntss'] }),
    block('sprom', { weight: 3, groupCode: 'sp' }),
    block('buildspec', { weight: 2, groupCode: 'sp' }),
    block('online1', { weight: 0, groupCode: 'freeBlocks', groupType: 'free', isFree: true }),
    block('online2', { weight: 0, groupCode: 'freeBlocks', groupType: 'free', isFree: true }),
    block('archives', { weight: 0, groupCode: 'freeBlocks', groupType: 'free', isFree: true }),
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

const SET_INFOBLOCKS = ['rus', 'reg', 'lv', 'la', 'lgeneral', 'bbb', 'ntss'];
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

    it('онлайн-архивы встают вместе с практикой, как при ручной отметке; прочие бесплатные, консалтинг и СТАР нет', () => {
        const composition = defaultCompositionFor(maximum, catalog, 'stv');
        expect([...composition.freeBlocks].sort()).toEqual(['online1', 'online2']);
        expect(composition.freeBlocks).not.toContain('archives');
        expect(composition.consalting).toBeNull();
        expect(composition.star).toBe(false);
    });

    it('тот же состав, что ручная отметка блоков набора по правилам', () => {
        const ctx = { complect: maximum, catalog, regionCode: 'stv' };
        const manual = maximumSet(catalog).infoblocks.reduce(
            (composition, code) => applyAction(composition, { kind: 'toggleInfoblock', code, checked: true }, ctx).composition,
            defaultComposition(maximum),
        );
        const auto = defaultCompositionFor(maximum, catalog, 'stv');
        expect([...auto.infoblocks].sort()).toEqual([...manual.infoblocks].sort());
        expect([...auto.freeBlocks].sort()).toEqual([...manual.freeBlocks].sort());
        expect(auto.regions).toEqual(manual.regions);
    });

    it('архива нет в каталоге: он не ставится', () => {
        const withoutOnline1: Catalog = {
            ...catalog,
            infoblocks: Object.fromEntries(Object.entries(catalog.infoblocks).filter(([code]) => code !== 'online1')),
        };
        expect(defaultCompositionFor(maximum, withoutOnline1, 'stv').freeBlocks).toEqual(['online2']);
    });

    describe('«ГАРАНТ-ИнФарм» в наборе', () => {
        const withInfarm: Catalog = {
            ...catalog,
            infoblocks: {
                ...catalog.infoblocks,
                infarm: block('infarm', { weight: 1, groupCode: 'sp' }),
                chekfarm: block('chekfarm', {
                    weight: 0, groupCode: 'freeBlocks', groupType: 'free', isFree: true, isShowing: false,
                }),
            },
        };

        it('вместе с ним встаёт бесплатный «Гарант ЧекФарм»', () => {
            const composition = defaultCompositionFor(maximum, withInfarm, 'stv');
            expect(composition.infoblocks).toContain('infarm');
            expect([...composition.freeBlocks].sort()).toEqual(['chekfarm', 'online1', 'online2']);
        });

        it('сделка, сохранённая до появления сервиса, изменённой не считается', () => {
            const composition = defaultCompositionFor(maximum, withInfarm, 'stv');
            const saved = { ...composition, freeBlocks: composition.freeBlocks.filter(code => code !== 'chekfarm') };
            expect(isCompositionCustomized(saved, maximum, withInfarm)).toBe(false);
            expect(shouldKeepCompositionOnComplectChange(saved, maximum, universalPlus, withInfarm)).toBe(false);
            // снятый архив остаётся правкой, как раньше
            const withoutArchive = { ...composition, freeBlocks: composition.freeBlocks.filter(code => code !== 'online1') };
            expect(isCompositionCustomized(withoutArchive, maximum, withInfarm)).toBe(true);
        });

        describe('переход «Максимум» → «Максимум. Вся Россия»', () => {
            const russia = complect('maximumRussia', 'universal', 0);
            const untouched = defaultCompositionFor(maximum, withInfarm, 'stv');
            const unmarked = applyAction(untouched, { kind: 'toggleFreeBlock', code: 'chekfarm', checked: false }, {
                catalog: withInfarm, complect: maximum, regionCode: 'stv',
            }).composition;

            it('снятый «Гарант ЧекФарм» остаётся снятым, остальной набор на месте', () => {
                expect(unmarked.freeBlocks).not.toContain('chekfarm');
                expect(shouldKeepCompositionOnComplectChange(unmarked, maximum, russia, withInfarm)).toBe(true);
                expect(shouldKeepCompositionOnComplectChange(unmarked, russia, maximum, withInfarm)).toBe(true);
                const moved = keptCompositionFor(unmarked, russia, withInfarm, 'stv');
                expect(moved.freeBlocks).toEqual(unmarked.freeBlocks);
                expect([...moved.infoblocks].sort()).toEqual([...untouched.infoblocks].sort());
            });

            it('нетронутый набор идёт прежним путём: умолчания нового комплекта с сервисом', () => {
                expect(shouldKeepCompositionOnComplectChange(untouched, maximum, russia, withInfarm)).toBe(false);
                expect(defaultCompositionFor(russia, withInfarm, 'stv').freeBlocks).toContain('chekfarm');
            });

            it('сервиса нет в каталоге: переход прежний', () => {
                const { chekfarm: _chekfarm, ...infoblocks } = withInfarm.infoblocks;
                const oldCatalog = { ...withInfarm, infoblocks };
                const composition = defaultCompositionFor(maximum, oldCatalog, 'stv');
                expect(shouldKeepCompositionOnComplectChange(composition, maximum, russia, oldCatalog)).toBe(false);
            });
        });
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
        // бесплатные менеджера остаются, добавленная практика судов общей юрисдикции ставит свой архив
        expect(after.freeBlocks).toEqual(['online2', 'online1']);
        expect(after.consalting).toBe('pkpremium');
        expect(after.star).toBe(true);
        // блок региона пришёл с набором: регион клиента встаёт в состав
        expect(after.regions).toEqual(['stv']);
    });

    it('режим «Без правил»: архивы не ставятся, как при ручной отметке без правил', () => {
        const before = managerComposition({ mode: 'free', freeBlocks: [] });
        const after = keptCompositionFor(before, maximum, catalog, 'stv');
        expect(after.freeBlocks).toEqual([]);
        expect(after.infoblocks).toEqual(expect.arrayContaining(SET_INFOBLOCKS));

        const ctx = { complect: maximum, catalog, regionCode: 'stv' };
        const manual = ['lv', 'lgeneral'].reduce(
            (composition, code) => applyAction(composition, { kind: 'toggleInfoblock', code, checked: true }, ctx).composition,
            before,
        );
        expect(manual.freeBlocks).toEqual([]);
        expect(reselectedComplectComposition(before, maximum, catalog, 'stv')?.freeBlocks).toEqual([]);
    });

    it('практика уже в составе, архивы менеджер снял: архивы не возвращаются', () => {
        const before = managerComposition({ infoblocks: ['rus', 'lv', 'la', 'lgeneral'], freeBlocks: [] });
        expect(keptCompositionFor(before, maximum, catalog, 'stv').freeBlocks).toEqual([]);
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

describe('повторное нажатие на уже выбранный комплект', () => {
    it('«Максимум» с частью снятых блоков снова отмечает весь набор тем же объединением', () => {
        const full = defaultCompositionFor(maximum, catalog, 'stv');
        const trimmed: Composition = {
            ...full,
            infoblocks: full.infoblocks.filter(code => !['lv', 'la', 'lgeneral', 'ntss', 'ntss_dop'].includes(code)),
            ers: ['erprov'],
            freeBlocks: [],
            lt: ['ltdisk'],
        };
        const reselected = reselectedComplectComposition(trimmed, maximum, catalog, 'stv');
        expect(reselected).toEqual(keptCompositionFor(trimmed, maximum, catalog, 'stv'));
        expect([...reselected!.infoblocks].sort()).toEqual([...full.infoblocks].sort());
        expect([...reselected!.ers].sort()).toEqual([...SET_ERS].sort());
        // вернувшаяся практика ставит свои архивы, собранное менеджером остаётся
        expect([...reselected!.freeBlocks].sort()).toEqual(['online1', 'online2']);
        expect(reselected!.lt).toEqual(['ltdisk']);
        expect(fitUniversalComplect(reselected!, { complect: maximum, catalog })).toBeNull();
    });

    it('остальные комплекты: состав не трогается, нажатие идёт прежним путём', () => {
        const composition = { ...defaultComposition(universalPlus), infoblocks: ['rus'] };
        expect(reselectedComplectComposition(composition, universalPlus, catalog, 'stv')).toBeNull();
        expect(reselectedComplectComposition(defaultComposition(buh), buh, catalog, 'stv')).toBeNull();
    });
});
