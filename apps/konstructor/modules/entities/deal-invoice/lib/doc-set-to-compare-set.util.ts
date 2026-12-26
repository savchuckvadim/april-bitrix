import type { DocRowSet } from '@/modules/entities/document-payload/model/dto';
import type { CompareRow, CompareSet } from './is-invoice-current.util';

/**
 * Набор документа (то, что фронт отправляет бэку для счёта) → набор для
 * сравнения. Читается так же, как бэк пишет строки в журнал (collectSetRows и
 * buildInvoiceMeta): все массивы `set.rows` подряд, у строки название,
 * `price.quantity` и `price.sum`; итог — `total[0].price.sum`, а без него сумма
 * строк.
 */
export const docSetToCompareSet = (docSet: DocRowSet): CompareSet => {
    const rows: CompareRow[] = Object.values(docSet.rows ?? {}).flatMap(group =>
        Array.isArray(group)
            ? group.map(row => ({
                  name: row.name,
                  quantity: row.price?.quantity ?? 0,
                  sum: row.price?.sum ?? 0,
              }))
            : [],
    );
    const total = docSet.total?.[0]?.price?.sum;
    return {
        rows,
        sum: typeof total === 'number' ? total : rows.reduce((acc, row) => acc + row.sum, 0),
    };
};
