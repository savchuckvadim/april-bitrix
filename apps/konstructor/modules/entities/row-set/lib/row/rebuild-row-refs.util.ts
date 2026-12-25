import {
    filterContractsForSupply,
    filterSuppliesForComplect,
    isCompatible,
    resolveContractForSupplyChange,
    resolveRefsForComplectChange,
    resolveSupply,
    type Catalog,
} from '../../../catalog';
import { defaultCompositionFor, keptCompositionFor } from '../../../composition';
import type { KRow } from '../../model/types';
import type { RowSetContext } from '../set';
import { buildGarantRow } from './build-garant-row.util';
import { quantityAfterContractChange } from './contract-quantity.util';

export interface RowRefsPatch {
    complectCode?: string;
    supplyCode?: string;
    contractCode?: string;
}

/**
 * Смена комплекта/ОД/договора garant-строки: цепочки сброса по матрице
 * совместимости + пересборка строки по каталогу (легаси
 * changeCurrentProductAndPrice). Смена комплекта даёт новое дефолтное
 * наполнение (defaultCompositionFor: у «Максимума» весь его набор) и
 * сбрасывает пользовательское имя. Количество сохраняется, пока договор
 * прежний или новый договор помесячный; переход на многомесячный договор
 * (выбранный или подставленный цепочкой сброса) ставит количество 1
 * (quantityAfterContractChange).
 * null = комбинация без цены или договор, который к поставке не подходит
 * (договор набора, выбранный для другого товара): правку не применять.
 * keepComposition: при смене комплекта наполнение остаётся прежним (меняется
 * только его комплект; на «Максимуме» к нему добавляется весь набор,
 * keptCompositionFor). Не задан: наполнение нового комплекта по умолчанию.
 * Сохранять состав просит только экран «Комплект» (shouldKeepCompositionOnComplectChange),
 * карточка строки на «Ценах» и наборы сравнения пересобирают его.
 */
export const rebuildRowWithRefs = (
    catalog: Catalog,
    context: RowSetContext,
    row: KRow,
    next: RowRefsPatch,
    options: { keepComposition?: boolean } = {},
): KRow | null => {
    if (!context.regionCode) return null;
    const complectCode = next.complectCode ?? row.refs.complectCode ?? '';
    const targetComplect = catalog.complects.byCode[complectCode];
    if (!targetComplect) return null;

    let supplyCode = next.supplyCode ?? row.refs.supplyCode;
    let contractCode = next.contractCode ?? row.refs.contractCode;
    const isComplectChange = Boolean(
        next.complectCode && next.complectCode !== row.refs.complectCode,
    );

    if (isComplectChange) {
        const resolved = resolveRefsForComplectChange(catalog, complectCode, {
            supplyCode,
            contractCode,
        });
        if (!resolved) return null;
        supplyCode = resolved.supplyCode;
        contractCode = resolved.contractCode;
    } else if (next.supplyCode) {
        const resolved = resolveContractForSupplyChange(
            catalog,
            targetComplect.type,
            supplyCode,
            contractCode,
        );
        if (!resolved) return null;
        contractCode = resolved;
    }
    // договор, заданный напрямую (договор набора), бывает чужим для поставки этого товара
    if (!isCompatible(catalog, targetComplect.type, supplyCode, contractCode)) return null;

    const rebuilt = buildGarantRow({
        catalog,
        regionCode: context.regionCode,
        withTax: context.withTax,
        key: row.key,
        setId: row.setId,
        role: row.role,
        complectCode,
        supplyCode,
        contractCode,
        composition: isComplectChange
            ? options.keepComposition && row.composition
                ? keptCompositionFor(row.composition, targetComplect, catalog, context.regionCode)
                : defaultCompositionFor(targetComplect, catalog, context.regionCode)
            : row.composition,
        quantity: quantityAfterContractChange(
            row.price.quantity,
            row.refs.contractCode,
            catalog.contracts.byCode[contractCode],
        ),
    });
    if (!rebuilt) return null;

    return {
        ...rebuilt,
        names: {
            ...rebuilt.names,
            alternativeName: isComplectChange
                ? null
                : row.names.alternativeName,
        },
    };
};

/** Почему строка не собралась: товар (null — до товара дело не дошло) и причина */
export interface RefsRebuildFailure {
    title: string | null;
    reason: string;
    /** Всё допустимо, нет только цены: сообщения, где поставка уже названа, говорят об этом короче */
    isPrice: boolean;
}

/**
 * Почему rebuildRowWithRefs вернул null — человеку: пустой каталог (нет
 * поставок/договоров/цен) раньше выглядел как «кнопка не работает».
 */
export const refsRebuildFailureOf = (
    catalog: Catalog,
    context: RowSetContext,
    row: KRow,
    next: RowRefsPatch,
): RefsRebuildFailure => {
    const failure = (title: string | null, reason: string): RefsRebuildFailure => ({ title, reason, isPrice: false });
    if (!context.regionCode) return failure(null, 'Сначала выберите регион');
    const complectCode = next.complectCode ?? row.refs.complectCode ?? '';
    const complect = catalog.complects.byCode[complectCode];
    if (!complect) return failure(null, `Комплект «${complectCode}» не найден в каталоге`);
    const title = complect.title;
    const supplies = filterSuppliesForComplect(catalog.supplies.items, complect.type);
    if (!supplies.length) {
        return failure(title, 'в каталоге нет видов поставки для линейки — каталог на сервере не заполнен');
    }
    const supplyCode = next.supplyCode ?? row.refs.supplyCode;
    const contracts = filterContractsForSupply(catalog, complect.type, supplyCode);
    if (!contracts.length) {
        return failure(title, `для поставки «${supplyCode}» нет допустимых договоров в каталоге`);
    }
    if (next.contractCode && !catalog.contracts.byCode[next.contractCode]) {
        return failure(title, `договора «${next.contractCode}» нет в каталоге портала`);
    }
    if (next.contractCode && !contracts.some(contract => contract.code === next.contractCode)) {
        const contractName = catalog.contracts.byCode[next.contractCode]?.name ?? next.contractCode;
        const supplyName = resolveSupply(catalog, supplyCode)?.name ?? supplyCode;
        return failure(title, `договор «${contractName}» не подходит к поставке «${supplyName}»`);
    }
    return { title, reason: 'нет цены для этой поставки и региона в прайсе каталога', isPrice: true };
};

export const explainRefsRebuildFailure = (
    catalog: Catalog,
    context: RowSetContext,
    row: KRow,
    next: RowRefsPatch,
): string => {
    const failure = refsRebuildFailureOf(catalog, context, row, next);
    return failure.title ? `${failure.title}: ${failure.reason}` : failure.reason;
};

/** Ключ главной строки general-сета — один на всё приложение. */
export const MAIN_ROW_KEY = 'general_main';

/**
 * Главная строка под новые рефы (шаги «Параметры» и «Комплект»): есть —
 * пересборка по правилам rebuildRowWithRefs; нет — новая строка с
 * наполнением комплекта по умолчанию и количеством набора (quantity: в
 * старой сборке без главного товара количество набора уже задано). null — у
 * комбинации нет цены.
 */
export const buildMainRowWithRefs = (
    catalog: Catalog,
    context: RowSetContext,
    mainRow: KRow | null,
    refs: Required<RowRefsPatch>,
    quantity?: number,
): KRow | null => {
    if (mainRow) return rebuildRowWithRefs(catalog, context, mainRow, refs);
    const complect = catalog.complects.byCode[refs.complectCode];
    if (!complect || !context.regionCode) return null;
    return buildGarantRow({
        catalog,
        regionCode: context.regionCode,
        withTax: context.withTax,
        key: MAIN_ROW_KEY,
        setId: 'general',
        role: 'main',
        ...refs,
        composition: defaultCompositionFor(complect, catalog, context.regionCode),
        quantity,
    });
};
