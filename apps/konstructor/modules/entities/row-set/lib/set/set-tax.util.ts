import type { Catalog } from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';
import { applyTaxChange } from '../price';

/**
 * Массовая смена налога поставщика (легаси changeProviderTax):
 * base ×1.05 / ÷1.05 с пересчётом current по сохранённой скидке.
 * ЛИЦЕНЗИОННЫЕ договоры (внутри applyTaxChange) и бесплатные строки
 * пропускаются. В отличие от sync — НЕ пересобирает строки по каталогу,
 * поэтому безопасна для восстановленных слепков (денормализованные цены живут).
 */
export const applySetTaxChange = (
    set: RowSet,
    catalog: Catalog,
    wasTaxed: boolean,
    nowTaxed: boolean,
    /** Строки, которым налог не меняем (нетронутые строки слепка с неизвестным налогом) */
    skipRow: ((row: KRow) => boolean) | null = null,
): RowSet => {
    let changed = false;
    const rows = set.rows.map(row => {
        if (row.isFree || skipRow?.(row)) return row;
        const contract = catalog.contracts.byCode[row.refs.contractCode];
        if (!contract) return row;
        const price = applyTaxChange(row.price, contract, wasTaxed, nowTaxed);
        if (price === row.price) return row;
        changed = true;
        return { ...row, price };
    });
    // ни одна цена не изменилась: набор остаётся тем же объектом, ручной итог цел
    return changed ? { ...set, totalPrice: null, rows } : set;
};

/**
 * Сумма строк, в которых сидит налог поставщика: без бесплатных и без
 * лицензионных договоров (у них ×1.05 нет). От неё считается «в том числе НДС 5%».
 */
export const taxedRowsSum = (set: RowSet, catalog: Catalog): number =>
    set.rows.reduce((sum, row) => (isTaxedRow(row, catalog) ? sum + row.price.sum : sum), 0);

/** В строке сидит налог поставщика: не бесплатная и не лицензионный договор. */
export const isTaxedRow = (row: KRow, catalog: Catalog): boolean => {
    if (row.isFree) return false;
    const contract = catalog.contracts.byCode[row.refs.contractCode];
    return contract !== undefined && contract.kind !== 'lic';
};
