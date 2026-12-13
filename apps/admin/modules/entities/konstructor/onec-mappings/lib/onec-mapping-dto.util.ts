import type {
    OnecCatalogItemRaw,
    OnecItemRef,
    OnecItemRefRaw,
    OnecMappingRow,
    OnecMappingRowRaw,
    OnecPickItem,
} from '../model';

/**
 * Значение поля, которое orval описал объектом (`nullable` без `type` в
 * спеке): по бэку там строка или `null`. Всё остальное считаем пустым.
 */
export const textOrNull = (value: unknown): string | null => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return null;
};

/** Ссылка на элемент: из ячейки соответствия или из списка справочника. */
export const toItemRef = (raw: OnecItemRefRaw | OnecCatalogItemRaw): OnecItemRef => ({
    catalog: raw.catalog,
    itemKey: raw.itemKey,
    guid: textOrNull(raw.guid),
    code: textOrNull(raw.code),
    name: raw.name,
    removed: raw.removed,
});

/** Элемент справочника для выбора в ячейке. */
export const toPickItem = (raw: OnecCatalogItemRaw): OnecPickItem => ({
    ...toItemRef(raw),
    isFolder: raw.isFolder,
});

/** Строка соответствий в доменном виде. */
export const toMappingRow = (raw: OnecMappingRowRaw): OnecMappingRow => ({
    entityType: raw.entityType,
    entityCode: raw.entityCode,
    entityName: raw.entityName,
    hint: textOrNull(raw.hint),
    cells: raw.cells.map(cell => ({
        catalog: cell.catalog,
        current: cell.current ? toItemRef(cell.current) : null,
        source: cell.source ?? null,
        suggestion: cell.suggestion ? toItemRef(cell.suggestion) : null,
    })),
});
