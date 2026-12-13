import type {
    OnecMappingCell,
    OnecMappingColumn,
    OnecMappingEntityType,
    OnecMappingRow,
} from '../model';
import {
    ONEC_MAPPING_TARGETS,
    SINGLE_COLUMN_TITLE,
    SINGLE_SLOT,
    SINGLE_TARGET_ENTITIES,
} from './onec-mapping.consts';

/**
 * Колонки вкладки: по колонке на справочник (у поставки четыре); у сущности
 * с одним соответствием — одна колонка с выбором из всех её справочников.
 */
export const mappingColumns = (entityType: OnecMappingEntityType): OnecMappingColumn[] => {
    const targets = ONEC_MAPPING_TARGETS[entityType];
    if (SINGLE_TARGET_ENTITIES.includes(entityType)) {
        return [{ slot: SINGLE_SLOT, title: SINGLE_COLUMN_TITLE, catalogs: targets }];
    }
    return targets.map(catalog => ({ slot: catalog, title: catalog, catalogs: [catalog] }));
};

/** Все справочники вкладки без повторов — их элементы нужны для выбора. */
export const columnCatalogs = (columns: readonly OnecMappingColumn[]): string[] => [
    ...new Set(columns.flatMap(column => column.catalogs)),
];

/**
 * Ячейка строки для колонки. У общего слота бэк отдаёт одну ячейку, её
 * справочник — тот, где лежит выбранный элемент; у остальных справочник
 * ячейки совпадает со слотом.
 */
export const cellOf = (
    row: OnecMappingRow,
    column: OnecMappingColumn,
): OnecMappingCell | undefined =>
    column.slot === SINGLE_SLOT
        ? row.cells[0]
        : row.cells.find(cell => cell.catalog === column.slot);
