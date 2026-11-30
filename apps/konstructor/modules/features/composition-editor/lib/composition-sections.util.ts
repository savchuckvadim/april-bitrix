import type { Catalog, KInfoblock, KInfogroup } from '@/modules/entities/catalog';
import {
    isIskraService,
    ltServiceCount,
    REGION_ROOT_CODE,
    type Composition,
    type CompositionAction,
    type LtPlacement,
} from '@/modules/entities/composition';
import { describeFreeBlock, type FreeBlockInfo } from './free-block-info.util';

export type SectionKind = 'infoblock' | 'er' | 'erPacket' | 'lt' | 'freeBlock';

export interface CompositionSectionItem {
    code: string;
    name: string;
    /** Вес блока; у LT — только «тяжёлые» сервисы (занимают несколько слотов) */
    weight: number | null;
}

/** Что показать меткой: вес, «в пакете» (ЭР там не весит) или ничего */
export type WeightMarkValue = number | 'in-packet' | null;

/** Что нужно знать о LT-сервисе основного списка */
export interface LtItemInfo {
    /** Куда система его положила; null — не отмечен */
    placement: LtPlacement | null;
    /** Закреплён в комплекте: снять нельзя (в режиме правил) */
    locked: boolean;
    /** Искра: вхождений в сборку и своя подпись для документов */
    iskra: { code: string; count: number; subtitle: string | null; baseName: string } | null;
}

export interface CompositionSectionItemView extends CompositionSectionItem {
    checked: boolean;
    mark: WeightMarkValue;
    /** Только у пунктов Legal Tech */
    lt: LtItemInfo | null;
    /** Только у бесплатных блоков */
    freeBlock: FreeBlockInfo | null;
}

export interface CompositionSectionView extends Omit<CompositionSection, 'items'> {
    items: CompositionSectionItemView[];
    checkedItems: CompositionSectionItemView[];
    /** Вес отмеченного в категории; null — скрыт настройкой или LT (в вес комплекта не входит) */
    weight: number | null;
}

export interface CompositionSection {
    code: string;
    title: string;
    kind: SectionKind;
    items: CompositionSectionItem[];
}

const TOGGLE_KIND = {
    infoblock: 'toggleInfoblock',
    er: 'toggleEr',
    erPacket: 'toggleErPacket',
    lt: 'toggleLt',
    freeBlock: 'toggleFreeBlock',
} as const;

/** Вид группы каталога; группы консалтинга, СТАР и Legal Tech выбираются своими блоками. */
const kindOfGroup = (group: KInfogroup): SectionKind | null => {
    if (group.code === 'per') return 'erPacket';
    if (group.type === 'er') return 'er';
    if (group.type === 'infoblocks') return 'infoblock';
    if (group.type === 'free') return 'freeBlock';
    return null;
};

/**
 * Пункт категории. Бесплатные блоки веса не имеют и входят в группу целиком;
 * бесплатные блоки других групп (бесплатные ЭР) в выборе не участвуют.
 */
const sectionItemOf = (block: KInfoblock | undefined, kind: SectionKind): CompositionSectionItem[] => {
    if (!block) return [];
    if (kind === 'freeBlock') return [{ code: block.code, name: block.name, weight: null }];
    return block.isFree ? [] : [{ code: block.code, name: block.name, weight: block.weight }];
};

/**
 * Порядок категорий по виду: инфоблоки, ЭР, пакеты ЭР, бесплатные блоки,
 * Legal Tech. В две колонки ЭР встают напротив пакетов ЭР, бесплатные блоки —
 * напротив Legal Tech. Внутри вида — порядок групп каталога.
 */
const SECTION_ORDER: Readonly<Record<SectionKind, number>> = {
    infoblock: 0,
    er: 1,
    erPacket: 2,
    freeBlock: 3,
    lt: 4,
};

/**
 * Категории наполнения по группам каталога (легаси CheckboxesContainer) +
 * Legal Tech отдельной категорией. Группа бесплатных блоков идёт своей
 * категорией под названием из каталога. Пустые категории не показываются.
 */
export const buildCompositionSections = (
    catalog: Catalog,
): CompositionSection[] => {
    const sections: CompositionSection[] = [];
    for (const group of catalog.groups) {
        const kind = kindOfGroup(group);
        if (!kind) continue;
        sections.push({
            code: group.code,
            title: group.name,
            kind,
            items: group.infoblockCodes.flatMap(code => sectionItemOf(catalog.infoblocks[code], kind)),
        });
    }
    sections.push({
        code: 'lt',
        title: 'Legal Tech',
        kind: 'lt',
        items: catalog.services.lt.map(service => ({
            code: service.code,
            name: service.name,
            weight: service.weight > 1 ? service.weight : null,
        })),
    });
    return sections
        .filter(section => section.items.length > 0)
        .sort((a, b) => SECTION_ORDER[a.kind] - SECTION_ORDER[b.kind]);
};

/** Отмечен ли пункт: ЭР и LT считаются и выбранными сами, и через пакет. */
export const isSectionItemChecked = (
    composition: Composition,
    kind: SectionKind,
    code: string,
): boolean => {
    switch (kind) {
        case 'infoblock':
            return composition.infoblocks.includes(code);
        case 'er':
            return (
                composition.ers.includes(code) ||
                composition.ersInPacket.includes(code)
            );
        case 'erPacket':
            return composition.erPackets.includes(code);
        case 'lt':
            return (
                composition.lt.includes(code) ||
                composition.ltInPacket.includes(code)
            );
        case 'freeBlock':
            return composition.freeBlocks.includes(code);
    }
};

/** Метка блока: ЭР внутри активного пакета веса не имеет */
export const itemWeightMark = (
    composition: Composition | null,
    kind: SectionKind,
    item: CompositionSectionItem,
): WeightMarkValue =>
    kind === 'er' && composition?.ersInPacket.includes(item.code)
        ? 'in-packet'
        : item.weight;

const ltPlacementOf = (composition: Composition, code: string): LtPlacement | null => {
    if (composition.lt.includes(code)) return 'included';
    return composition.ltInPacket.includes(code) ? 'paid' : null;
};

const describeLtItem = (
    composition: Composition | null,
    item: CompositionSectionItem,
    pinnedLt: string | null,
): LtItemInfo => ({
    placement: composition && ltPlacementOf(composition, item.code),
    locked: pinnedLt === item.code && composition?.mode === 'rules',
    iskra: isIskraService(item.code)
        ? {
              code: item.code,
              count: composition ? ltServiceCount(composition, item.code) : 0,
              subtitle: composition?.ltSubtitles?.[item.code] ?? null,
              baseName: item.name,
          }
        : null,
});

/**
 * Категория для отрисовки: отметки, метки с учётом настройки, вес отмеченного.
 * regionsWeight — вес регионов состава: региональный блок весит ровно столько
 * (в каталоге у блока свой вес, но в вес комплекта он не входит).
 */
export const describeSection = (
    section: CompositionSection,
    composition: Composition | null,
    showWeights: boolean,
    pinnedLt: string | null = null,
    regionsWeight: number | null = null,
): CompositionSectionView => {
    const items = section.items.map(item => {
        const mark =
            section.kind === 'infoblock' && item.code === REGION_ROOT_CODE && regionsWeight !== null
                ? regionsWeight
                : itemWeightMark(composition, section.kind, item);
        const lt = section.kind === 'lt' ? describeLtItem(composition, item, pinnedLt) : null;
        return {
            ...item,
            name: lt?.iskra?.subtitle ?? item.name,
            checked: composition !== null && isSectionItemChecked(composition, section.kind, item.code),
            // «в пакете» — не вес, а состояние: остаётся и при скрытых весах
            mark: showWeights || mark === 'in-packet' ? mark : null,
            lt,
            freeBlock: section.kind === 'freeBlock' ? describeFreeBlock(composition, item.code) : null,
        };
    });
    const checkedItems = items.filter(item => item.checked);
    const weight = checkedItems.reduce(
        (sum, item) => sum + (typeof item.mark === 'number' ? item.mark : 0),
        0,
    );
    return {
        ...section,
        items,
        checkedItems,
        // LT и бесплатные блоки в вес комплекта не входят
        weight: showWeights && section.kind !== 'lt' && section.kind !== 'freeBlock' ? weight : null,
    };
};

export const toggleSectionItem = (
    kind: SectionKind,
    code: string,
    checked: boolean,
): CompositionAction => ({ kind: TOGGLE_KIND[kind], code, checked });
