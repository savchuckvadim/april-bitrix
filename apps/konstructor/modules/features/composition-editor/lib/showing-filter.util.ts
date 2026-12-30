import type { Catalog, KComplect, KInfoblock } from '@/modules/entities/catalog';
import { freeCompanionOf, type Composition } from '@/modules/entities/composition';

/** Коды блоков, которые есть в наполнении (любого вида). */
const codesOf = (source: {
    infoblocks: string[];
    ers: string[];
    erPackets: string[];
    freeBlocks: string[];
}): Set<string> => new Set([...source.infoblocks, ...source.ers, ...source.erPackets, ...source.freeBlocks]);

/**
 * Блок с флагом «Отображается» = false предлагается только комплектам, у которых он
 * в наполнении по умолчанию. Если он уже стоит в текущем составе, его показываем,
 * чтобы можно было снять. Блок без флага виден везде.
 * Спутник, которого без платного блока не бывает («Гарант ЧекФарм»), виден, пока
 * этот платный блок в составе, при любом флаге: снятого спутника можно вернуть.
 */
export const isInfoblockOffered = (
    block: Pick<KInfoblock, 'code' | 'isShowing'> | undefined,
    complect: Pick<KComplect, 'defaults'> | null | undefined,
    composition: Composition | null | undefined,
): boolean => {
    if (!block) return true;
    const companion = freeCompanionOf(block.code);
    if (block.isShowing !== false && !companion?.needsParent) return true;
    const marked = composition ? codesOf(composition) : new Set<string>();
    if (marked.has(block.code)) return true;
    if (companion?.needsParent) return companion.parents.some(code => marked.has(code));
    return complect ? codesOf(complect.defaults).has(block.code) : false;
};

/** Каталог без скрытых для этого комплекта блоков в списках групп. */
export const catalogOfferedFor = (
    catalog: Catalog,
    composition: Composition | null | undefined,
): Catalog => {
    const complect = composition ? (catalog.complects.byCode[composition.complectCode] ?? null) : null;
    const hidden = Object.values(catalog.infoblocks).filter(
        block => !isInfoblockOffered(block, complect, composition),
    );
    if (hidden.length === 0) return catalog;
    const hiddenCodes = new Set(hidden.map(block => block.code));
    return {
        ...catalog,
        groups: catalog.groups.map(group => ({
            ...group,
            infoblockCodes: group.infoblockCodes.filter(code => !hiddenCodes.has(code)),
        })),
    };
};
