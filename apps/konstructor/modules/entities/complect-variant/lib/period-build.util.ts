import type { Catalog } from '../../catalog/model/types';
// прямым путём: баррель набора тянет слушатели
import { buildProductRows } from '../../row-set/lib/bitrix/build-product-rows.util';
import type { PeriodVariantBuild, SnapshotV2 } from '../../snapshot/model/types';
import { toVariantProductRow } from './variant-product-rows';

/**
 * Набор варианта на следующий период из живой сборки. Автор и элемент периода в
 * нём пустые: набор лежит внутри слепка этого периода, а в новой сделке станет
 * записью варианта.
 */
export const periodBuildOf = (variantSmartId: number, live: SnapshotV2, catalog: Catalog): PeriodVariantBuild => {
    const { savedAt: _savedAt, documents: _documents, invoiceNumberOwner: _owner, ...build } = live;
    return {
        variantSmartId,
        snapshot: { ...build, userId: null, serviceSmartId: null },
        productRows: buildProductRows(live.general, catalog).map(toVariantProductRow),
    };
};
