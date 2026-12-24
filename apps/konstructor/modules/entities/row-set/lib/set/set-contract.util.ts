import type { Catalog, KContract } from '../../../catalog';
import { filterContractsForSupply } from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';
import { rebuildRowWithRefs } from '../row/rebuild-row-refs.util';
import { garantRows } from './set-ops.util';
import type { RowSetContext } from './sync-set.util';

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

/** Новый договор всем товарам Гаранта набора: либо меняются все строки, либо ни одна. */
export const changeSetContract = (
    catalog: Catalog,
    context: RowSetContext,
    set: RowSet,
    contractCode: string,
): SetContractChange => {
    const rows: KRow[] = [];
    for (const row of garantRows(set)) {
        if (row.refs.contractCode === contractCode) continue;
        const rebuilt = rebuildRowWithRefs(catalog, context, row, { contractCode });
        if (!rebuilt) return { ok: false, failedRow: row };
        rows.push(rebuilt);
    }
    return { ok: true, rows };
};
