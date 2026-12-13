import type { OnecCatalogItem, OnecCatalogItemRaw } from '../model';

/**
 * Значение поля, которое orval описал объектом (`nullable` без `type` в
 * спеке): по бэку там строка или `null`. Всё остальное считаем пустым.
 */
export const textOrNull = (value: unknown): string | null => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return null;
};

/** Элемент из ответа сгенерированного клиента — в доменный вид. */
export const toCatalogItem = (raw: OnecCatalogItemRaw): OnecCatalogItem => ({
    ...raw,
    guid: textOrNull(raw.guid),
    code: textOrNull(raw.code),
    synonym: textOrNull(raw.synonym),
    inn: textOrNull(raw.inn),
    kpp: textOrNull(raw.kpp),
});
