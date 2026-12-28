import type {
    Catalog,
    ComplectType,
    KContract,
    KSupply,
    SupplyKind,
} from '../model/types';
import { isCustomSupplyCode, makeCustomSupplyCode, resolveSupply } from './custom-od.util';
import { SUPPLY_CODE_FLASH, SUPPLY_CODE_LOCAL, SUPPLY_CODE_STD } from './legacy-codes';

/**
 * Единая матрица совместимости комплект × поставка × договор.
 * В легаси была продублирована в трёх местах (generateGarantProducts,
 * filterContracts, filterSupplies) — здесь единственный источник истины.
 */

/** Поставки, доступные линейке: PROF — без Стандартной и Локальной */
export const filterSuppliesForComplect = (
    supplies: KSupply[],
    complectType: ComplectType,
): KSupply[] => {
    if (complectType !== 'prof') return supplies;
    return supplies.filter(
        supply =>
            !(supply.type === 'internet' && supply.usersQuantity === 0) &&
            supply.code !== 'proxima_local',
    );
};

/**
 * Поставки для селекта ОД главного товара: линейка комплекта × вид доступа,
 * выбранный на старте (его несёт текущая поставка главной строки: шаг
 * «Параметры» применяет вид к строке). Поставка другого вида в списке — ловушка:
 * для комбинации нет цены или договора. Вид текущей поставки не распознан —
 * вся линейка.
 */
export const filterSuppliesForCurrentKind = (
    catalog: Catalog,
    complectType: ComplectType,
    currentSupplyCode: string,
): KSupply[] => {
    const supplies = filterSuppliesForComplect(
        catalog.supplies.items,
        complectType,
    );
    const kind = resolveSupply(catalog, currentSupplyCode)?.type;
    return kind ? supplies.filter(supply => supply.type === kind) : supplies;
};

/** Коды договоров, допустимые для комбинации линейка × поставка */
export const allowedContractCodes = (
    complectType: ComplectType,
    supply: Pick<KSupply, 'type' | 'code'>,
): readonly string[] => {
    if (supply.type === 'internet') {
        return complectType === 'prof'
            ? [
                  'internet',
                  'abonHalf',
                  'abonYear',
                  'abonTwoYears',
                  'lic',
                  'licHalf',
                  'licYear',
                  'licTwoYears',
                  'key',
              ]
            : ['internet', 'lic', 'licHalf', 'licYear', 'licTwoYears', 'key'];
    }
    // proxima: Флэш — только договор услуг
    if (supply.code === 'proxima_flash') return ['proxima'];
    return ['proxima', 'lic', 'licHalf', 'licYear', 'licTwoYears', 'key'];
};

export const filterContractsForSupply = (
    catalog: Catalog,
    complectType: ComplectType,
    supplyCode: string,
): KContract[] => {
    // resolveSupply: справочник ИЛИ синтетическая X-ОД
    const supply = resolveSupply(catalog, supplyCode);
    if (!supply) return [];
    const allowed = allowedContractCodes(complectType, supply);
    return catalog.contracts.items.filter(contract =>
        allowed.includes(contract.code),
    );
};

export const isCompatible = (
    catalog: Catalog,
    complectType: ComplectType,
    supplyCode: string,
    contractCode: string,
): boolean => {
    const supply = resolveSupply(catalog, supplyCode);
    if (!supply) return false;
    return allowedContractCodes(complectType, supply).includes(contractCode);
};

/** Особые поставки (Стандартная, Флэш, Локальная): по числу ОД их не подбирают */
const isSpecialSupply = (supply: KSupply): boolean =>
    supply.usersQuantity === 0 ||
    supply.code === SUPPLY_CODE_STD ||
    supply.code === SUPPLY_CODE_FLASH ||
    supply.code === SUPPLY_CODE_LOCAL;

/** Ближайшая по числу ОД обычная поставка; при равном расстоянии — с меньшим числом */
const nearestByUsers = (supplies: KSupply[], usersQuantity: number): KSupply | undefined =>
    [...supplies].sort(
        (a, b) =>
            Math.abs(a.usersQuantity - usersQuantity) - Math.abs(b.usersQuantity - usersQuantity) ||
            a.usersQuantity - b.usersQuantity,
    )[0];

/**
 * Поставка товара под вид доступа (решение владельца 25.12.2026: вид доступа в
 * наборе один, его задаёт ведущий товар). Тот же вид: поставка прежняя, если
 * линейке она доступна (X-ОД всегда). Другой вид или поставка линейке
 * недоступна: столько же ОД (Интернет 2 ОД → Проксима 2 ОД; X-ОД остаётся X-ОД
 * с тем же числом), иначе ближайшая по числу ОД; подбор по числу ОД от
 * порядка каталога не зависит. Особые поставки (Стандартная по числу ОД 0 или
 * по коду, Флэш, Локальная) в подбор не идут: только по выбору менеджера.
 * Прежней поставки нет: первая обычная поставка вида по порядку каталога
 * (решение владельца 25.12.2026: обычная 1 ОД, «Интернет 1 ОД» и «Проксима
 * 1 ОД»; в фикстуре первой Проксимой стоит Флэш, на проде порядок задаёт бэк,
 * поэтому особые отсеиваются до выбора). null — у линейки нет поставок этого
 * вида.
 */
export const supplyForAccessKind = (
    catalog: Catalog,
    complectType: ComplectType,
    currentSupplyCode: string | null,
    kind: SupplyKind,
): string | null => {
    const supplies = filterSuppliesForComplect(catalog.supplies.items, complectType).filter(
        supply => supply.type === kind,
    );
    const regular = supplies.filter(supply => !isSpecialSupply(supply));
    const current = currentSupplyCode ? resolveSupply(catalog, currentSupplyCode) : null;
    if (!current) return (regular[0] ?? supplies[0])?.code ?? null;
    if (current.type === kind && (isCustomSupplyCode(current.code) || supplies.some(item => item.code === current.code))) {
        return current.code;
    }
    if (isCustomSupplyCode(current.code)) {
        const custom = makeCustomSupplyCode(kind, current.usersQuantity);
        if (resolveSupply(catalog, custom)) return custom;
    }
    return (nearestByUsers(regular, current.usersQuantity) ?? supplies[0])?.code ?? null;
};

/** Подпись вида доступа для сообщений */
export const supplyKindTitle = (kind: SupplyKind): string => (kind === 'internet' ? 'Интернет' : 'Проксима');

/**
 * Цепочка сброса при смене комплекта (легаси selectCreatingRowsProp):
 * поставка остаётся, если новой линейке она доступна; иначе — поставка того же
 * вида доступа с тем же или ближайшим числом ОД (supplyForAccessKind), затем
 * договор → первый допустимый. Совместимые прежние значения сохраняются.
 */
export const resolveRefsForComplectChange = (
    catalog: Catalog,
    complectCode: string,
    prev: { supplyCode: string; contractCode: string },
): { supplyCode: string; contractCode: string } | null => {
    const complect = catalog.complects.byCode[complectCode];
    if (!complect) return null;
    const kind =
        resolveSupply(catalog, prev.supplyCode)?.type ??
        filterSuppliesForComplect(catalog.supplies.items, complect.type)[0]?.type;
    if (!kind) return null;
    const supplyCode = supplyForAccessKind(catalog, complect.type, prev.supplyCode, kind);
    if (!supplyCode) return null;
    const contractCode = resolveContractForSupplyChange(
        catalog,
        complect.type,
        supplyCode,
        prev.contractCode,
    );
    if (!contractCode) return null;
    return { supplyCode, contractCode };
};

/** Смена поставки: несовместимый договор сбрасывается на первый допустимый */
export const resolveContractForSupplyChange = (
    catalog: Catalog,
    complectType: ComplectType,
    supplyCode: string,
    prevContractCode: string,
): string | null => {
    const contracts = filterContractsForSupply(
        catalog,
        complectType,
        supplyCode,
    );
    if (contracts.some(contract => contract.code === prevContractCode)) {
        return prevContractCode;
    }
    return contracts[0]?.code ?? null;
};

export interface BuildParams {
    complectType: ComplectType;
    supplyKind: SupplyKind;
}

export interface MainRefs {
    complectCode: string;
    supplyCode: string;
    contractCode: string;
}

/**
 * Рефы главной строки под параметры сборки (шаг «Параметры»: линейка × вид
 * доступа). Совместимое прежнее сохраняется: комплект — если той же линейки,
 * поставка — если того же вида доступа (включая X-ОД). Другой вид доступа:
 * поставка с тем же числом ОД (supplyForAccessKind). Договор — по цепочке
 * сброса. null — для комбинации нет ни одной поставки.
 */
export const resolveRefsForBuildParams = (
    catalog: Catalog,
    params: BuildParams,
    prev: Partial<MainRefs> | null,
): MainRefs | null => {
    const prevComplect = prev?.complectCode
        ? catalog.complects.byCode[prev.complectCode]
        : undefined;
    const complect =
        prevComplect?.type === params.complectType
            ? prevComplect
            : catalog.complects[params.complectType][0];
    if (!complect) return null;

    const supplyCode = supplyForAccessKind(
        catalog,
        params.complectType,
        prev?.supplyCode ?? null,
        params.supplyKind,
    );
    if (!supplyCode) return null;

    const contractCode = resolveContractForSupplyChange(
        catalog,
        params.complectType,
        supplyCode,
        prev?.contractCode ?? '',
    );
    if (!contractCode) return null;

    return { complectCode: complect.code, supplyCode, contractCode };
};
