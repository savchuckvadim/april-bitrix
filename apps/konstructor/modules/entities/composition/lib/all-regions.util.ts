import type { Catalog } from '../../catalog';
import type { Composition } from '../model/types';
import { compositionRegionCodes, syncRegionRoot } from './regions-edit';
import { union } from './utils';

/**
 * «В составе все регионы»: признак по справочнику регионов каталога (бэк отдаёт
 * его целиком, регионы портала помечены inPortal). По нему документы, поля
 * сделки и сводки на экранах печатают одну строку вместо перечня регионов.
 */

/** Как называется законодательство, когда в составе все регионы каталога */
export const ALL_REGIONS_LEGISLATION = 'Законодательство всех регионов России';

/** Справочник из одного региона «всей Россией» не считается: печатается его законодательство */
const MIN_ALL_REGIONS = 2;

/** В составе все регионы каталога, с весом или без */
export const hasAllRegions = (composition: Composition, catalog: Catalog): boolean => {
    const { items } = catalog.regions;
    if (items.length < MIN_ALL_REGIONS) return false;
    const codes = new Set(compositionRegionCodes(composition));
    return codes.size >= items.length && items.every(region => codes.has(region.code));
};

/**
 * Все регионы каталога в составе, объединением: регион клиента первым, за ним
 * регионы, которые уже выбрал менеджер, затем остальные по порядку справочника.
 * Добавленные регионы считают вес; регион, переведённый менеджером в «не
 * считать», остаётся там. Рутовый блок «Региональное законодательство»
 * включается вместе с регионами. Каталог без регионов состав не меняет.
 */
export const withAllRegions = (
    composition: Composition,
    catalog: Catalog,
    clientRegionCode: string | null | undefined,
): Composition => {
    const { items } = catalog.regions;
    if (!items.length) return composition;
    const unweighted = new Set(composition.regionsUnweighted);
    const client = clientRegionCode && !unweighted.has(clientRegionCode) ? [clientRegionCode] : [];
    return syncRegionRoot({
        ...composition,
        regions: union(
            client,
            composition.regions,
            items.map(region => region.code).filter(code => !unweighted.has(code)),
        ),
    });
};
