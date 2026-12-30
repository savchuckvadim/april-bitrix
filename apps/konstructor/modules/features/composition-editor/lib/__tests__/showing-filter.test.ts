import { describe, expect, it } from 'vitest';
import oldInit from '../../../../entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '@/modules/entities/catalog';
import { defaultComposition, type Composition } from '@/modules/entities/composition';
import { buildCompositionSections } from '../composition-sections.util';
import { catalogOfferedFor, isInfoblockOffered } from '../showing-filter.util';

const base = catalogFromOldInit(oldInit);
const [withIt, other] = base.complects.prof;
const CODE = 'freesemi';

const hiddenCatalog = (isShowing?: boolean) => {
    const group = base.groups.find(item => item.type === 'free')!;
    return {
        ...base,
        groups: base.groups.map(item =>
            item === group ? { ...item, infoblockCodes: [...item.infoblockCodes, CODE] } : item,
        ),
        infoblocks: {
            ...base.infoblocks,
            [CODE]: { ...base.infoblocks[group.infoblockCodes[0]!]!, code: CODE, name: 'Семинары', isShowing: isShowing as boolean },
        },
        complects: {
            ...base.complects,
            byCode: {
                ...base.complects.byCode,
                [withIt!.code]: {
                    ...withIt!,
                    defaults: { ...withIt!.defaults, freeBlocks: [...withIt!.defaults.freeBlocks, CODE] },
                },
            },
        },
    };
};

const codesFor = (catalog: ReturnType<typeof hiddenCatalog>, complectCode: string, freeBlocks: string[] = []) => {
    const complect = catalog.complects.byCode[complectCode]!;
    const composition = { ...defaultComposition(complect), freeBlocks: [...defaultComposition(complect).freeBlocks.filter(c => c !== CODE), ...freeBlocks] };
    return buildCompositionSections(catalogOfferedFor(catalog, composition))
        .flatMap(section => section.items.map(item => item.code));
};

describe('фильтр блоков по флагу «Отображается»', () => {
    it('виден у комплекта, где блок в умолчаниях', () => {
        expect(codesFor(hiddenCatalog(false), withIt!.code, [CODE])).toContain(CODE);
    });
    it('скрыт у другого комплекта', () => {
        expect(codesFor(hiddenCatalog(false), other!.code)).not.toContain(CODE);
    });
    it('виден, если уже стоит в составе', () => {
        expect(codesFor(hiddenCatalog(false), other!.code, [CODE])).toContain(CODE);
    });
    it('без поля или true виден везде', () => {
        expect(codesFor(hiddenCatalog(undefined), other!.code)).toContain(CODE);
        expect(codesFor(hiddenCatalog(true), other!.code)).toContain(CODE);
        expect(isInfoblockOffered(undefined, null, null)).toBe(true);
    });
});

describe('«Гарант ЧекФарм» предлагается вместе с «ГАРАНТ-ИнФарм»', () => {
    const complect = other!;
    const compositionWith = (patch: Partial<Composition>): Composition => ({ ...defaultComposition(complect), ...patch });
    const offered = (isShowing: boolean, patch: Partial<Composition>) =>
        isInfoblockOffered({ code: 'chekfarm', isShowing }, complect, compositionWith(patch));

    it('без ИнФарма его в списке нет при любом флаге', () => {
        expect(offered(false, { infoblocks: ['rus'], freeBlocks: [] })).toBe(false);
        expect(offered(true, { infoblocks: ['rus'], freeBlocks: [] })).toBe(false);
        expect(isInfoblockOffered({ code: 'chekfarm', isShowing: true }, complect, null)).toBe(false);
    });
    it('с ИнФармом он есть, даже если его сняли', () => {
        expect(offered(false, { infoblocks: ['rus', 'infarm'], freeBlocks: [] })).toBe(true);
        expect(offered(true, { infoblocks: ['rus', 'infarm'], freeBlocks: ['chekfarm'] })).toBe(true);
    });
    it('остался в составе без ИнФарма (режим «Без правил»): виден, чтобы можно было снять', () => {
        expect(offered(false, { infoblocks: ['rus'], freeBlocks: ['chekfarm'] })).toBe(true);
    });
    it('онлайн-архивы видны и без судебной практики', () => {
        expect(
            isInfoblockOffered({ code: 'online2', isShowing: true }, complect, compositionWith({ infoblocks: ['rus'], freeBlocks: [] })),
        ).toBe(true);
    });
});
