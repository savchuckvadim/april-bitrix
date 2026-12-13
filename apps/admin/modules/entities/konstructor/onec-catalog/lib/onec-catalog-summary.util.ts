import type { OnecCatalogOption, OnecCatalogSummary } from '../model';
import { ONEC_CATALOG_KEYS } from './onec-catalog.consts';

/** Справочник из известного списка выгрузки. */
export const isKnownCatalog = (catalog: string): boolean =>
    ONEC_CATALOG_KEYS.includes(catalog);

/**
 * Сводка в порядке выгрузки бухгалтера; незнакомые ключи — в конце по
 * алфавиту.
 */
export const sortCatalogSummary = (
    rows: readonly OnecCatalogSummary[],
): OnecCatalogSummary[] => {
    const rank = (catalog: string): number => {
        const index = ONEC_CATALOG_KEYS.indexOf(catalog);
        return index === -1 ? ONEC_CATALOG_KEYS.length : index;
    };
    return [...rows].sort(
        (a, b) =>
            rank(a.catalog) - rank(b.catalog) ||
            a.catalog.localeCompare(b.catalog, 'ru'),
    );
};

/** Всего записей во всех справочниках, удалённые включительно (как в сводке бэка). */
export const summaryTotal = (rows: readonly OnecCatalogSummary[]): number =>
    rows.reduce((sum, row) => sum + row.total, 0);

/** Варианты выбора справочника — в порядке сводки. */
export const catalogOptions = (
    rows: readonly OnecCatalogSummary[],
): OnecCatalogOption[] => rows.map(row => ({ value: row.catalog, label: row.catalog }));
