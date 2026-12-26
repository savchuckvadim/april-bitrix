import type { Catalog, ComplectType, KContract, KSupply } from '../../../catalog';
import {
    filterContractsForSupply,
    filterSuppliesForComplect,
    filterSuppliesForCurrentKind,
} from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';
import { applyCommercialEdit } from '../price';
import { quantityAfterContractChange } from '../row/contract-quantity.util';
import { rebuildRowWithRefs } from '../row/rebuild-row-refs.util';
import { garantRows, leadGarantRow } from './set-ops.util';
import type { RowSetContext } from './sync-set.util';

/**
 * Поставки товара в наборе (вид доступа в наборе один, его задаёт ведущий
 * товар): ведущий «Основного» — только вид своей поставки (вид меняет шаг
 * «Параметры»); ведущий набора «Для сравнения» — любые, смена вида переводит
 * весь набор; остальные товары и новый товар мастера — вид ведущего. Набора
 * нет или он пуст — любые поставки линейки. rowKey null — новый товар.
 */
export const suppliesInSet = (
    catalog: Catalog,
    set: RowSet | null,
    complectType: ComplectType,
    rowKey: string | null,
): KSupply[] => {
    const lead = set ? leadGarantRow(set) : null;
    if (!set || !lead) return filterSuppliesForComplect(catalog.supplies.items, complectType);
    if (lead.key === rowKey && set.kind !== 'general') {
        return filterSuppliesForComplect(catalog.supplies.items, complectType);
    }
    return filterSuppliesForCurrentKind(catalog, complectType, lead.refs.supplyCode);
};

/** Товар с поставкой, для которой ищется общий договор (поставка может быть будущей, после перевода вида) */
export interface ContractEntry {
    row: KRow;
    complectCode: string | null | undefined;
    supplyCode: string;
}

/**
 * Кто мешает общему договору: идём от первого (ведущего), товар, с которым
 * общих договоров не остаётся, — мешает; его пропускаем и идём дальше.
 * Товар без комплекта не проверяется: он не соберётся дальше сам.
 */
export const contractBlockersAmong = (catalog: Catalog, entries: ContractEntry[]): ContractEntry[] => {
    const allowedOf = (entry: ContractEntry): string[] | null => {
        const complect = catalog.complects.byCode[entry.complectCode ?? ''];
        return complect ? filterContractsForSupply(catalog, complect.type, entry.supplyCode).map(item => item.code) : null;
    };
    const [first, ...rest] = entries;
    const initial = first ? allowedOf(first) : null;
    if (!initial) return [];
    let common: string[] = initial;
    const blockers: ContractEntry[] = [];
    for (const entry of rest) {
        const allowed = allowedOf(entry);
        if (!allowed) continue;
        const next: string[] = common.filter(code => allowed.includes(code));
        if (next.length) common = next;
        else blockers.push(entry);
    }
    return blockers;
};

/** Товары, из-за которых у поставок набора нет общего договора (подсказка карточки). Общий договор есть — никто. */
export const contractBlockers = (catalog: Catalog, set: RowSet): KRow[] =>
    contractsForSet(catalog, set).length
        ? []
        : contractBlockersAmong(
              catalog,
              garantRows(set).map(row => ({ row, complectCode: row.refs.complectCode, supplyCode: row.refs.supplyCode })),
          ).map(entry => entry.row);

/** Договор набора: один на все товары Гаранта. null — в наборе договоры разные. */
export const setContractCode = (set: RowSet): string | null => {
    const codes = new Set(garantRows(set).map(row => row.refs.contractCode));
    return codes.size === 1 ? ([...codes][0] ?? null) : null;
};

/** Договоры, которые подходят всем товарам Гаранта набора: договор меняется сразу у всех. */
export const contractsForSet = (catalog: Catalog, set: RowSet): KContract[] => {
    const perRow = garantRows(set).map(row => {
        const complect = catalog.complects.byCode[row.refs.complectCode ?? ''];
        return complect ? filterContractsForSupply(catalog, complect.type, row.refs.supplyCode) : [];
    });
    const [first = [], ...rest] = perRow;
    return first.filter(contract => rest.every(list => list.some(item => item.code === contract.code)));
};

export type SetContractChange =
    | { ok: true; rows: KRow[] }
    /** Строка, для которой у договора нет цены: набор остаётся прежним целиком */
    | { ok: false; failedRow: KRow };

/**
 * Новый договор всем товарам Гаранта набора: либо меняются все строки, либо ни одна.
 * Договор, который к поставке товара не подходит, тоже отказ (rebuildRowWithRefs).
 * Количество идёт по правилу смены договора (quantityAfterContractChange):
 * переход на многомесячный договор ставит 1 каждому пересобранному товару.
 * Количество едино по набору, поэтому товар, который уже стоял на этом договоре,
 * получает то же количество без пересборки; сервисные строки возьмут его у
 * ведущего товара при пересборке набора (syncSetWithComposition).
 * previousCode — договор набора до правки. По умолчанию он берётся из set;
 * applyRowToSet передаёт его сам: в set там уже лежит товар на новом договоре.
 * null: договоры товаров отличались, для набора любой договор новый.
 */
export const changeSetContract = (
    catalog: Catalog,
    context: RowSetContext,
    set: RowSet,
    contractCode: string,
    previousCode: string | null = setContractCode(set),
): SetContractChange => {
    const contract = catalog.contracts.byCode[contractCode];
    const rows: KRow[] = [];
    for (const row of garantRows(set)) {
        if (row.refs.contractCode === contractCode) {
            const quantity = quantityAfterContractChange(row.price.quantity, previousCode, contract);
            if (quantity !== row.price.quantity) {
                rows.push({ ...row, price: applyCommercialEdit(row.price, { kind: 'quantity', value: quantity }) });
            }
            continue;
        }
        const rebuilt = rebuildRowWithRefs(catalog, context, row, { contractCode });
        if (!rebuilt) return { ok: false, failedRow: row };
        rows.push(rebuilt);
    }
    return { ok: true, rows };
};
