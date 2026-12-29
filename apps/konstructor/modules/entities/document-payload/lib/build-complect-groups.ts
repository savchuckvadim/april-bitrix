import type { Catalog, KInfoblock, KRegion } from '../../catalog';
import { STAR_SUBSERVICES } from '../../catalog';
import type { Composition } from '../../composition';
import {
    ALL_REGIONS_LEGISLATION,
    allLtServiceCodes,
    compositionRegionCodes,
    hasAllRegions,
    ltServiceCount,
    ltServiceSubtitle,
    printedConsalting,
    REGION_ROOT_CODE,
} from '../../composition';
import type { DocComplectGroup, DocGroupType, DocInfoblock } from '../model/dto';

/**
 * Группы наполнения для документа (легаси getDocumentInfoblocks): только
 * выбранные блоки, по группам с легаси-названиями и типами; регионы — в
 * группу НПА блоками `isRegion`; бесплатные isLa-архивы — в судебную
 * практику; ЭР/пакеты/LT/консалтинг/СТАР/академия — своими группами.
 * LT — сервисы наполнения и собранных пакетов LT-other без повторов и без
 * самих пакетов (легаси handleLtByLtOther: пакет виден строкой цены), Искра с
 * подписью «(N×20 запросов в день)» или своей; СТАР — пакет и его подсервисы
 * (легаси star.items). Консалтинг — горячая линия и одна услуга: старшая из
 * той, что входит в комплекты, и платной (printedConsalting).
 */

/** Группа каталога (init v2 / фикстура) → легаси-группа документа */
const GROUP_BY_CODE: Record<string, { type: DocGroupType; name: string }> = {
    npa: { type: 'npa', name: 'Нормативно-правовые акты' },
    sud: { type: 'la', name: 'Судебная практика' },
    la: { type: 'la', name: 'Судебная практика' },
    cons: { type: 'cons', name: 'Консультационные материалы' },
    c: { type: 'cons', name: 'Консультационные материалы' },
    spec: { type: 'sp', name: 'Специализированные блоки' },
    new: { type: 'sp', name: 'Новые блоки' },
    sp: { type: 'sp', name: 'Специализированные блоки' },
};
const GROUP_META: Record<DocGroupType, string> = {
    npa: 'Нормативно-правовые акты',
    la: 'Судебная практика',
    cons: 'Консультационные материалы',
    sp: 'Специализированные блоки',
    free: 'Бесплатные блоки',
    er: 'Энциклопедии решений',
    per: 'Пакеты энциклопедий решений',
    consulting: 'Правовой консалтинг',
    lt: 'Legal Tech',
    star: 'СТАР',
    academy: 'Академия Гарант',
};
const ORDER: DocGroupType[] = ['npa', 'la', 'cons', 'sp', 'free', 'er', 'per', 'consulting', 'lt', 'star', 'academy'];

const toDocInfoblock = (
    block: KInfoblock | undefined,
    code: string,
    overrides: Partial<DocInfoblock> = {},
): DocInfoblock => ({
    name: block?.name ?? code,
    title: block?.name ?? code,
    number: 0,
    code,
    checked: true,
    weight: block?.weight ?? 0,
    description: block?.description ?? null,
    isLa: block?.isLa ?? false,
    isRegion: false,
    subtitle: null,
    ...overrides,
});

/** Вес региона в документе (легаси): считающий вес — 0.5, остальные — 0; вес Москвы из каталога сюда не идёт */
const REGION_DOC_WEIGHT = 0.5;

interface DocRegionEntry {
    code: string;
    region: KRegion | undefined;
    weight: number;
}

/** Регионы наполнения: сначала считающие вес, затем без веса; каждый код один раз */
const docRegionEntries = (catalog: Catalog, composition: Composition): DocRegionEntry[] => {
    const counted = new Set(composition.regions);
    return compositionRegionCodes(composition).map(code => ({
        code,
        weight: counted.has(code) ? REGION_DOC_WEIGHT : 0,
        region: catalog.regions.byCode[code],
    }));
};

/** Законодательство региона: полное название блока, иначе название региона */
const legislationOf = ({ region, code }: DocRegionEntry): string => region?.infoblock || region?.title || code;

const toRegionBlock = (
    block: Pick<DocInfoblock, 'code' | 'name' | 'title' | 'weight' | 'description'>,
): DocInfoblock => ({
    ...block,
    number: 0,
    checked: true,
    isLa: false,
    isRegion: true,
    subtitle: null,
});

/** Все регионы одним блоком: нужен, только когда рутового блока reg в наполнении нет */
const ALL_REGIONS_BLOCK = toRegionBlock({
    code: 'all_regions',
    name: ALL_REGIONS_LEGISLATION,
    title: ALL_REGIONS_LEGISLATION,
    weight: REGION_DOC_WEIGHT,
    description: ALL_REGIONS_LEGISLATION,
});

/**
 * Региональное законодательство в форме легаси (document-infoblocks-utils):
 * рутовый блок reg несёт законодательство первого региона наполнения (регион
 * клиента, пока он в составе), остальные регионы идут блоками isRegion со
 * своим законодательством в title и без повторов. Блок региона, чьё название
 * совпало с рутовым, не дублируется: бэк тоже отсекает такой дубль. В составе
 * все регионы каталога (hasAllRegions) — перечня нет, одна строка
 * ALL_REGIONS_LEGISLATION в рутовом блоке (без него отдельным блоком isRegion).
 * Она же стоит и в name: заявка на поставку печатает name, документы — title.
 */
const buildRegionBlocks = (
    catalog: Catalog,
    composition: Composition,
): { root: Partial<DocInfoblock>; regions: DocInfoblock[] } => {
    const hasRoot = composition.infoblocks.includes(REGION_ROOT_CODE);
    if (hasAllRegions(composition, catalog)) {
        return hasRoot
            ? { root: { name: ALL_REGIONS_LEGISLATION, title: ALL_REGIONS_LEGISLATION }, regions: [] }
            : { root: {}, regions: [ALL_REGIONS_BLOCK] };
    }
    const entries = docRegionEntries(catalog, composition);
    const primary = hasRoot ? entries[0] : undefined;
    const rootTitle = primary ? legislationOf(primary) : null;
    const regions = entries
        .filter(entry => legislationOf(entry) !== rootTitle)
        .map(entry =>
            toRegionBlock({
                code: entry.code,
                name: entry.region?.title ?? entry.code,
                title: legislationOf(entry),
                weight: entry.weight,
                description: entry.region?.infoblock ?? null,
            }),
        );
    return { root: rootTitle ? { title: rootTitle } : {}, regions };
};

export const buildComplectGroups = (
    catalog: Catalog,
    composition: Composition,
    /** Комплекты, чьё наполнение объединено в составе: у набора из нескольких комплектов — все */
    complectCodes: readonly string[] = [composition.complectCode],
): DocComplectGroup[] => {
    const groups = new Map<DocGroupType, DocInfoblock[]>();
    const push = (type: DocGroupType, item: DocInfoblock) => {
        const list = groups.get(type) ?? [];
        list.push(item);
        groups.set(type, list);
    };

    const regionBlocks = buildRegionBlocks(catalog, composition);
    for (const code of composition.infoblocks) {
        const block = catalog.infoblocks[code];
        const type = block ? (GROUP_BY_CODE[block.groupCode]?.type ?? 'sp') : 'sp';
        push(type, toDocInfoblock(block, code, code === REGION_ROOT_CODE ? regionBlocks.root : {}));
    }
    // остальные регионы — рядом с «Региональным законодательством» в НПА
    for (const block of regionBlocks.regions) push('npa', block);
    for (const code of composition.freeBlocks) {
        const block = catalog.infoblocks[code];
        push(block?.isLa ? 'la' : 'free', toDocInfoblock(block, code));
    }
    for (const code of composition.ers) push('er', toDocInfoblock(catalog.infoblocks[code], code));
    for (const code of composition.erPackets) push('per', toDocInfoblock(catalog.infoblocks[code], code));

    const ltOf = (code: string) => catalog.services.lt.find(service => service.code === code);
    for (const code of allLtServiceCodes(composition)) {
        const service = ltOf(code);
        push('lt', {
            name: service?.name ?? code,
            title: service?.fullName ?? service?.name ?? code,
            number: 0,
            code,
            checked: true,
            weight: service?.weight ?? 1,
            description: null,
            isLa: false,
            isRegion: false,
            subtitle: ltServiceSubtitle(
                { code, name: service?.name ?? code },
                ltServiceCount(composition, code),
                composition.ltSubtitles?.[code],
            ),
        });
    }

    for (const service of printedConsalting(catalog, complectCodes, composition.consalting)) {
        push('consulting', {
            name: service.name,
            title: service.fullName || service.name,
            number: 0,
            code: service.code,
            checked: true,
            weight: service.weight,
            description: null,
            isLa: false,
            isRegion: false,
            subtitle: null,
        });
    }
    if (composition.star) {
        for (const service of catalog.services.star.length ? catalog.services.star : [null]) {
            push('star', {
                name: service?.name ?? 'СТАР',
                title: service?.fullName ?? 'СТАР',
                number: 0,
                code: service?.code ?? 'starpack',
                checked: true,
                weight: service?.weight ?? 0,
                description: null,
                isLa: false,
                isRegion: false,
                subtitle: null,
            });
        }
        // подсервисы СТАР — описание в КП, веса и цены не имеют
        for (const sub of STAR_SUBSERVICES) {
            push('star', {
                name: sub.name,
                title: sub.name,
                number: 0,
                code: sub.code,
                checked: true,
                weight: 0,
                description: sub.description,
                isLa: false,
                isRegion: false,
                subtitle: null,
            });
        }
    }
    if (composition.academy) {
        const pkg = catalog.academy.find(item => item.code === composition.academy);
        if (pkg) {
            push('academy', {
                name: pkg.name,
                title: pkg.name,
                number: 0,
                code: pkg.code,
                checked: true,
                weight: 0,
                description: null,
                isLa: false,
                isRegion: false,
                subtitle: null,
            });
        }
    }

    return ORDER.filter(type => groups.has(type)).map(type => ({
        groupsName: GROUP_META[type],
        type,
        value: groups.get(type) ?? [],
    }));
};
