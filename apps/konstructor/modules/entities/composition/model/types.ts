import type { Catalog, KComplect } from '../../catalog';
// файл констант, не баррель: баррель каталога тянет адаптеры
import { LEGACY_FREEBLOCK_ALIASES } from '../../catalog/lib/legacy-codes';

/**
 * Состав (наполнение) комплекта. В отличие от легаси — НЕ синглтон:
 * привязывается к конкретной garant-строке любого сета (KRow.composition).
 * Вся адресация — по code.
 */

export type CompositionMode = 'rules' | 'free';

/**
 * Дополнительный платный пакет Legal Tech (легаси IOtherLtPack, modules/
 * legal-tech-other): произвольный набор LT-сервисов, пакет подбирается по
 * суммарному весу (2/4/5/10). Живёт в наполнении строки — строка lt_other
 * в сете производна от него (как LT-пакет от ltInPacket).
 */
export interface LtOtherPacket {
    /** Стабильный ключ пакета (nanoid) — он же ключ строки в сете */
    id: string;
    /** Коды LT-сервисов пакета */
    services: string[];
    /** Своё название вместо имени пакета каталога (легаси alternativePacketName) */
    alternativeName: string | null;
}

/** Где лежит LT-сервис основного списка: бесплатно в комплекте или в платном пакете */
export type LtPlacement = 'included' | 'paid';

export interface Composition {
    complectCode: string;
    /** rules — автокоррекции и запреты; free — только подсветка нарушений */
    mode: CompositionMode;
    /** Инфоблоки наполнения (codes) */
    infoblocks: string[];
    /** ЭР, выбранные отдельно (вес 0.5 каждая) */
    ers: string[];
    /** Активные пакеты ЭР (вес 1) */
    erPackets: string[];
    /** ЭР, покрытые активными пакетами (вес 0, производное) */
    ersInPacket: string[];
    /** LT-сервисы, входящие в комплект бесплатно */
    lt: string[];
    /** LT-сервисы сверх лимита — платный пакет по суммарному весу */
    ltInPacket: string[];
    /** Дополнительные пакеты LT (легаси LT Other) — по строке lt_other на каждый */
    ltOther: LtOtherPacket[];
    /** Своя подпись сервиса в документах по коду (легаси iskraConfig: Искра) */
    ltSubtitles?: Record<string, string>;
    /** Бесплатные блоки */
    freeBlocks: string[];
    /** Платный консалтинг: sovex | pkpremium | null (hotline всегда включён) */
    consalting: string | null;
    star: boolean;
    /** Код пакета академии или null */
    academy: string | null;
    /**
     * Регионы в составе, которые считают вес (codes): вес берётся из каталога
     * (KRegion.weight). Рутовый блок «Региональное законодательство» (reg)
     * включён, пока в этом или в соседнем списке есть хоть один регион.
     */
    regions: string[];
    /**
     * Регионы в составе, которые вес не считают (легаси noWidth): блок есть в
     * документах, но комплект от него не растёт. Код живёт только в одном из
     * двух списков.
     */
    regionsUnweighted: string[];
}

export interface CompositionCtx {
    complect: KComplect;
    catalog: Catalog;
    /**
     * Текущий регион сборки: тумблер рутового блока «Региональное
     * законодательство» добавляет/снимает именно его (легаси
     * onRegionInfoblockChange). Без региона тумблер трогает только блок.
     */
    regionCode?: string | null;
    /**
     * Сборка ведётся сервисным отделом: ему доступен средний пакет LT-other
     * (вес 4), отделу продаж — нет (легаси getCurrentPacksgeByServices).
     */
    serviceDepartment?: boolean;
    /**
     * Срок сделки в месяцах (количество × длительность договора): пакет
     * академии «на срок» должен совпадать с ним. null/undefined — неизвестен.
     */
    termMonths?: number | null;
}

/**
 * error — действие отклонено правилом; warning — нарушение состава, строгость
 * показа задаёт настройка (alert.types.ts); advice — совет: состав верный,
 * жёлтый при любой строгости.
 */
export type RuleViolationLevel = 'error' | 'warning' | 'advice';

export interface RuleViolation {
    /** Машинный код нарушения (для тестов и UI) */
    code: string;
    message: string;
    /** error (по умолчанию) — в rules-режиме отклоняет действие; warning и advice — только подсветка */
    level?: RuleViolationLevel;
}

export interface RuleResult {
    composition: Composition;
    violations: RuleViolation[];
    /** Человекочитаемые описания автокоррекций (rules-режим) */
    autoFixes: string[];
}

export type CompositionAction =
    | { kind: 'toggleInfoblock'; code: string; checked: boolean }
    | { kind: 'toggleEr'; code: string; checked: boolean }
    | { kind: 'toggleErPacket'; code: string; checked: boolean }
    | { kind: 'toggleLt'; code: string; checked: boolean }
    | { kind: 'moveLt'; code: string; to: LtPlacement }
    | { kind: 'setLtSubtitle'; code: string; subtitle: string | null }
    | { kind: 'toggleFreeBlock'; code: string; checked: boolean }
    | { kind: 'setConsalting'; code: string | null }
    | { kind: 'toggleStar'; checked: boolean }
    | { kind: 'setAcademy'; code: string | null }
    | { kind: 'toggleRegion'; code: string; checked: boolean }
    /** Регионы целиком: считающие вес и не считающие (окно «Регионы») */
    | { kind: 'setRegions'; counted: string[]; unweighted: string[] }
    /** Перевод региона между «считать вес» и «не считать» */
    | { kind: 'toggleRegionWeight'; code: string; counted: boolean }
    | { kind: 'removeRegion'; code: string }
    /** Снять наполнение: блоки, ЭР, пакеты ЭР, регионы, бесплатные блоки (кнопка «Очистить») */
    | { kind: 'clearFilling' }
    | { kind: 'addLtOtherPacket'; id: string }
    | { kind: 'removeLtOtherPacket'; id: string }
    | { kind: 'toggleLtOtherService'; id: string; code: string; checked: boolean }
    | { kind: 'renameLtOtherPacket'; id: string; name: string | null };

export type CompositionActionKind = CompositionAction['kind'];

/**
 * Единый контракт правила (этап 5.1). Правило — отдельный файл с тестом:
 * `apply` обрабатывает свои действия (null — «не моё действие»), `validate` —
 * сквозная проверка состава после любого действия (подсветка, в rules-режиме
 * ошибки уровня error блокируют). Реестр — lib/rules/registry.ts.
 */
export interface Rule {
    code: string;
    /** Действия, которые правило применяет; пусто — только валидация */
    actions: readonly CompositionActionKind[];
    apply?: (
        composition: Composition,
        action: CompositionAction,
        ctx: CompositionCtx,
    ) => RuleResult | null;
    validate?: (composition: Composition, ctx: CompositionCtx) => RuleViolation[];
}

export const violation = (
    code: string,
    message: string,
    level: RuleViolationLevel = 'error',
): RuleViolation => ({ code, message, level });

export const isBlocking = (item: RuleViolation): boolean =>
    (item.level ?? 'error') === 'error';

/** Состав по умолчанию из дефолтов комплекта каталога */
export const defaultComposition = (
    complect: KComplect,
    mode: CompositionMode = 'rules',
): Composition => ({
    complectCode: complect.code,
    mode,
    infoblocks: [...complect.defaults.infoblocks],
    ers: [...complect.defaults.ers],
    erPackets: [...complect.defaults.erPackets],
    ersInPacket: [...complect.defaults.ersInPacket],
    lt: [...complect.defaults.lt],
    ltInPacket: [...complect.defaults.ltInPacket],
    ltOther: [],
    freeBlocks: [...complect.defaults.freeBlocks],
    consalting: null,
    star: complect.defaults.star,
    academy: null,
    regions: [],
    regionsUnweighted: [],
});

/** Списки регионов из слепка: без второго списка (старые записи), без повторов, код только в одном списке */
const normalizeRegionLists = (
    composition: Partial<Pick<Composition, 'regions' | 'regionsUnweighted'>>,
): Pick<Composition, 'regions' | 'regionsUnweighted'> => {
    const regions = [...new Set(Array.isArray(composition.regions) ? composition.regions : [])];
    const unweighted = Array.isArray(composition.regionsUnweighted) ? composition.regionsUnweighted : [];
    return {
        regions,
        regionsUnweighted: [...new Set(unweighted)].filter(code => !regions.includes(code)),
    };
};

/**
 * Старые коды бесплатных блоков (bcaonsalting_free, ltsemi_free, pbcaonsalting)
 * кодами каталога, без повторов: слепок с обоими кодами базы знаний даёт один
 * блок.
 */
export const normalizeFreeBlockCodes = (codes: readonly string[]): string[] => [
    ...new Set(codes.map(code => LEGACY_FREEBLOCK_ALIASES[code] ?? code)),
];

/**
 * Состав из старого слепка v2: недостающие списки получают пустое значение,
 * пакеты убираются из отдельных ЭР (раньше init клал их и туда — вес считался
 * дважды), состав пакетов — без повторов, старые коды бесплатных блоков
 * (bcaonsalting_free, ltsemi_free, pbcaonsalting) — кодами каталога.
 */
export const normalizeComposition = (
    composition: Composition,
): Composition => ({
    ...composition,
    ltOther: Array.isArray(composition.ltOther) ? composition.ltOther : [],
    ers: composition.ers.filter(code => !composition.erPackets.includes(code)),
    ersInPacket: [...new Set(composition.ersInPacket)],
    // старые коды бесплатных блоков из слепков v1 → коды каталога
    freeBlocks: normalizeFreeBlockCodes(composition.freeBlocks),
    ...normalizeRegionLists(composition),
});
