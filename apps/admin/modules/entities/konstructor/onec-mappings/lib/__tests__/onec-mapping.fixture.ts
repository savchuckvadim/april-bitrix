import type {
    OnecItemRef,
    OnecMappingCell,
    OnecMappingRow,
    OnecPickItem,
} from '../../model';

/** Ссылка на элемент справочника для тестов. */
export const ref = (catalog: string, itemKey: string, over: Partial<OnecItemRef> = {}): OnecItemRef => ({
    catalog,
    itemKey,
    guid: itemKey,
    code: null,
    name: `Элемент ${itemKey}`,
    removed: false,
    ...over,
});

/** Элемент для выбора. */
export const pickItem = (
    catalog: string,
    itemKey: string,
    over: Partial<OnecPickItem> = {},
): OnecPickItem => ({ ...ref(catalog, itemKey), isFolder: false, ...over });

/** Ячейка соответствия. */
export const cell = (catalog: string, over: Partial<OnecMappingCell> = {}): OnecMappingCell => ({
    catalog,
    current: null,
    source: null,
    suggestion: null,
    ...over,
});

/** Строка соответствий. */
export const row = (
    entityCode: string,
    cells: OnecMappingCell[],
    over: Partial<OnecMappingRow> = {},
): OnecMappingRow => ({
    entityType: 'supply',
    entityCode,
    entityName: `Запись ${entityCode}`,
    hint: null,
    cells,
    ...over,
});
