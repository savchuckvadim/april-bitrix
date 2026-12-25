import {
    resolveContractForSupplyChange,
    resolveSupply,
    supplyForAccessKind,
    type Catalog,
    type KContract,
} from '@/modules/entities/catalog';
import type { Composition } from '@/modules/entities/composition';
import {
    applyRowToSet,
    buildGarantRow,
    contractsForSet,
    leadGarantRow,
    setContractCode,
    suppliesInSet,
    type KRow,
    type RowSet,
    type RowSetContext,
    type SetRowsChange,
} from '@/modules/entities/row-set';

export interface BuilderRefs {
    complectCode: string;
    supplyCode: string;
    contractCode: string;
}

/** Стартовый выбор, если в сборке ещё нет товаров */
const FALLBACK_REFS: BuilderRefs = { complectCode: 'buh', supplyCode: 'internet_1', contractCode: 'internet' };

/**
 * Стартовый выбор мастера: комплект, поставка и договор товара-образца
 * (главный, иначе ведущий «Основного»), но поставка — только из допустимых
 * набору (suppliesInSet: вид ведущего). Образца нет или его поставка не
 * подходит — первая обычная поставка вида 1 ОД (supplyForAccessKind, решение
 * владельца 25.12.2026), договор — по цепочке сброса.
 */
export const initialBuilderRefs = (catalog: Catalog, targetSet: RowSet | null, seed: KRow | null): BuilderRefs => {
    const complectCode = seed?.refs.complectCode ?? FALLBACK_REFS.complectCode;
    const complect = catalog.complects.byCode[complectCode];
    if (!complect) return FALLBACK_REFS;
    const supplies = suppliesInSet(catalog, targetSet, complect.type, null);
    const seedSupply = seed?.refs.supplyCode ?? FALLBACK_REFS.supplyCode;
    const seedKind = resolveSupply(catalog, seedSupply)?.type;
    const kind = supplies.some(supply => supply.type === seedKind) ? seedKind : supplies[0]?.type;
    const supplyCode =
        (supplies.some(supply => supply.code === seedSupply) ? seedSupply : null) ??
        (kind ? supplyForAccessKind(catalog, complect.type, null, kind) : null) ??
        seedSupply;
    const contractCode =
        resolveContractForSupplyChange(catalog, complect.type, supplyCode, seed?.refs.contractCode ?? FALLBACK_REFS.contractCode) ??
        FALLBACK_REFS.contractCode;
    return { complectCode, supplyCode, contractCode };
};

/** Договор нового товара в мастере */
export interface BuilderContractChoice {
    /** Договоры в чипах: подходящие и товару, и набору */
    contracts: KContract[];
    /** Договор, с которым товар встанет */
    contractCode: string;
    /** Договор набора подошёл товару: он и берётся, чипов нет */
    isFixed: boolean;
    /** Выбор станет договором всего набора */
    changesSetContract: boolean;
    /** Для этой поставки нет договора, общего с набором: добавить нельзя */
    isUnavailable: boolean;
}

/**
 * Договор нового товара (договор в наборе общий, решение владельца 25.12.2026):
 * - договор набора подходит товару — берётся он;
 * - не подходит — в чипах только договоры, которые подходят и товару, и всем
 *   товарам набора; выбор станет договором набора; по умолчанию первый из них;
 * - общего договора у набора нет (новый набор для сравнения, старая сделка с
 *   разными договорами) — товар встаёт со своим договором, набор не меняется.
 * chosen — договор, выбранный в мастере (цепочки сброса держат его допустимым
 * для поставки товара).
 */
export const builderContractChoice = (
    catalog: Catalog,
    set: RowSet | null,
    rowContracts: KContract[],
    chosen: string,
): BuilderContractChoice => {
    const setCode = set ? setContractCode(set) : null;
    if (!set || !setCode) {
        return { contracts: rowContracts, contractCode: chosen, isFixed: false, changesSetContract: false, isUnavailable: false };
    }
    const fixed = rowContracts.find(contract => contract.code === setCode);
    if (fixed) {
        return { contracts: [fixed], contractCode: fixed.code, isFixed: true, changesSetContract: false, isUnavailable: false };
    }
    const forSet = contractsForSet(catalog, set);
    const contracts = rowContracts.filter(contract => forSet.some(item => item.code === contract.code));
    const picked = contracts.find(contract => contract.code === chosen) ?? contracts[0];
    return {
        contracts,
        contractCode: picked?.code ?? chosen,
        isFixed: false,
        changesSetContract: Boolean(picked),
        isUnavailable: !picked,
    };
};

export interface RowAddInput {
    key: string;
    role: KRow['role'];
    complectCode: string;
    supplyCode: string;
    contractCode: string;
    composition: Composition;
}

/**
 * Новый товар в набор: количество ведущего товара (количество в наборе общее),
 * его договор — по applyRowToSet (другой договор при общем договоре набора —
 * договор всего набора, количество по quantityAfterContractChange). null — у
 * комбинации нет цены.
 */
export const planRowAdd = (
    catalog: Catalog,
    context: RowSetContext,
    set: RowSet,
    input: RowAddInput,
): SetRowsChange | null => {
    if (!context.regionCode) return null;
    const lead = leadGarantRow(set);
    const row = buildGarantRow({
        catalog,
        regionCode: context.regionCode,
        withTax: context.withTax,
        setId: set.id,
        ...input,
        quantity: lead?.price.quantity,
    });
    return row ? applyRowToSet(catalog, context, set, row) : null;
};

/** Подпись поля договора в мастере */
export const builderContractLabel = (choice: BuilderContractChoice): string =>
    choice.changesSetContract ? 'Тип договора — станет договором набора' : 'Тип договора';

/** Подсказка, когда добавить нельзя: у поставки нет договора, общего с набором */
export const BUILDER_NO_COMMON_CONTRACT =
    'Для этой поставки нет договора, общего с товарами набора: выберите другую поставку';
