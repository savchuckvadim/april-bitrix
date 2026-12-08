import { resolveSupply, type Catalog } from '@/modules/entities/catalog';
import type { KRow } from '@/modules/entities/row-set';

/**
 * Вид поставки рядом с именем garant-строки («Комплект + Вид поставки»,
 * легаси-формат). В имя не входит: КП печатает поставку отдельной строкой,
 * поэтому переименование меняет только комплект. resolveSupply — справочник
 * или синтетическая X-ОД.
 */
export const getRowSupplySuffix = (row: KRow, catalog: Catalog): string => {
    if (row.productType !== 'garant') return '';
    return resolveSupply(catalog, row.refs.supplyCode)?.name ?? '';
};

/** Подпись рефов сервисной строки: «Вид поставки • Договор» */
export const getServiceRefsLabel = (row: KRow, catalog: Catalog): string => {
    const supply = resolveSupply(catalog, row.refs.supplyCode);
    const contract = catalog.contracts.byCode[row.refs.contractCode];
    return [supply?.name, contract?.name].filter(Boolean).join(' • ');
};
