import type { Catalog } from '@/modules/entities/catalog';
import {
    ALL_REGIONS_LEGISLATION,
    compositionRegionCodes,
    hasAllRegions,
    regionCodesWeight,
    type Composition,
} from '@/modules/entities/composition';

/** Что показать у регионального блока на экране наполнения */
export interface RegionsSummary {
    /** Название блока: законодательство региона клиента, всех регионов или общее название */
    title: string;
    /** Вес регионов состава (только считающие вес) */
    weight: number;
    /** Хвост строки под блоком: «регион клиента · а также: …»; пусто, если блок назван одним регионом клиента */
    details: string;
}

export const REGION_ROOT_TITLE = 'Региональное законодательство';

/** Сколько регионов перечислить под блоком поимённо, остальные идут числом */
const MAX_LISTED_REGIONS = 10;

const listRegions = (titles: string[]): string => {
    const listed = titles.slice(0, MAX_LISTED_REGIONS).join(', ');
    const rest = titles.length - MAX_LISTED_REGIONS;
    return rest > 0 ? `${listed} и ещё ${rest}` : listed;
};

const regionTitle = (catalog: Catalog, code: string, unweighted: boolean): string => {
    const title = catalog.regions.byCode[code]?.title ?? code;
    return unweighted ? `${title} (без веса)` : title;
};

/** Все регионы каталога коротко: регион клиента и число остальных вместо перечня */
const allRegionsDetails = (
    catalog: Catalog,
    composition: Composition,
    codes: string[],
    clientRegionCode: string | null,
): string => {
    const isClientListed = Boolean(clientRegionCode && codes.includes(clientRegionCode));
    const count =
        clientRegionCode && isClientListed
            ? `${regionTitle(catalog, clientRegionCode, false)} · а также все остальные регионы: ${codes.length - 1}`
            : `все регионы: ${codes.length}`;
    const unweighted = composition.regionsUnweighted.length;
    return unweighted ? `${count}, без веса: ${unweighted}` : count;
};

/**
 * Название блока — законодательство региона клиента, когда регион один и это
 * регион клиента; в составе все регионы каталога — «Законодательство всех
 * регионов России»; иначе общее «Региональное законодательство». Под блоком вес
 * регионов и перечень: регион клиента, затем «а также» остальные (длинный
 * перечень обрывается числом).
 */
export const describeRegions = (
    catalog: Catalog,
    composition: Composition,
    clientRegionCode: string | null,
    rootName: string = REGION_ROOT_TITLE,
): RegionsSummary => {
    const codes = compositionRegionCodes(composition);
    const weight = regionCodesWeight(composition.regions, catalog);
    const client = clientRegionCode ? catalog.regions.byCode[clientRegionCode] : undefined;
    const isOnlyClient = codes.length === 1 && codes[0] === clientRegionCode;

    if (isOnlyClient && client?.infoblock) {
        return { title: client.infoblock, weight, details: '' };
    }

    if (hasAllRegions(composition, catalog)) {
        return {
            title: ALL_REGIONS_LEGISLATION,
            weight,
            details: allRegionsDetails(catalog, composition, codes, clientRegionCode),
        };
    }

    const clientInList = Boolean(clientRegionCode && codes.includes(clientRegionCode));
    const others = codes
        .filter(code => code !== clientRegionCode)
        .map(code => regionTitle(catalog, code, composition.regionsUnweighted.includes(code)));
    const parts: string[] = [];
    if (clientInList && clientRegionCode) {
        parts.push(regionTitle(catalog, clientRegionCode, composition.regionsUnweighted.includes(clientRegionCode)));
    }
    if (others.length) parts.push(`${clientInList ? 'а также' : 'регионы'}: ${listRegions(others)}`);

    return { title: rootName, weight, details: parts.join(' · ') };
};
