import type { Catalog } from '@/modules/entities/catalog';
import { TAX_COEFFICIENT, type RowSet, buildTotalRow, isTaxedRow, taxedRowsSum } from '@/modules/entities/row-set';

/**
 * Сводка сета: «Всего наименований K на сумму X ₽[, в том числе НДС 5% — Y ₽]»
 * (легаси format-set-block-summary: vat = sum − sum / 1.05).
 */
export const formatSetSummary = (set: RowSet, withTax: boolean, catalog: Catalog): string => {
    const total = buildTotalRow(set);
    if (!total) return 'Пусто';
    const sum = total.price.sum;
    const formatted = sum.toLocaleString('ru-RU', {
        maximumFractionDigits: 2,
    });
    let text = `Всего наименований ${set.rows.length} на сумму ${formatted} ₽`;
    if (withTax) {
        // НДС только в строках с налогом: без лицензионных договоров и бесплатных
        const base = set.rows.every(row => row.isFree || isTaxedRow(row, catalog)) ? sum : taxedRowsSum(set, catalog);
        if (base > 0) {
            const vat = base - base / TAX_COEFFICIENT;
            text += `, в том числе НДС 5% — ${vat.toLocaleString('ru-RU', {
                maximumFractionDigits: 2,
            })} ₽`;
        }
    }
    return text;
};
