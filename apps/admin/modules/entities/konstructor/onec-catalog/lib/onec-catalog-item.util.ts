import type {
    OnecCatalogItem,
    OnecCatalogItemForm,
    OnecCatalogItemPatch,
} from '../model';

/**
 * Имя для показа: 1С кладёт в имена табуляции и пробелы по краям
 * («\tГАРАНТ-Бухгалтер»), в таблице они только мешают.
 */
export const displayName = (name: string): string => name.trim() || '(без имени)';

/** Начальные значения формы правки. */
export const itemFormOf = (item: OnecCatalogItem): OnecCatalogItemForm => ({
    name: item.name,
    code: item.code ?? '',
});

/** Что мешает сохранить форму; `null` — можно сохранять. */
export const itemFormIssue = (form: OnecCatalogItemForm): string | null =>
    form.name.trim() ? null : 'Наименование не может быть пустым';

/**
 * Правка для бэка: только тронутые поля. Сравнение идёт с исходным
 * значением как есть, поэтому нетронутое имя с табуляцией 1С не уходит
 * на запись обрезанным. Пустой код — `null` (стереть). Ничего не
 * поменялось — `null`.
 */
export const itemPatchOf = (
    item: OnecCatalogItem,
    form: OnecCatalogItemForm,
): OnecCatalogItemPatch | null => {
    const patch: OnecCatalogItemPatch = {};
    if (form.name !== item.name) patch.name = form.name.trim();
    if (form.code !== (item.code ?? '')) patch.code = form.code.trim() || null;
    return Object.keys(patch).length > 0 ? patch : null;
};

/** Синоним, если он что-то добавляет к имени (у «ВидДоговора» обычно совпадает). */
export const synonymOf = (item: OnecCatalogItem): string | null =>
    item.synonym && item.synonym.trim() !== item.name.trim() ? item.synonym.trim() : null;

/** На странице есть элементы с ИНН или КПП — показываем колонку реквизитов. */
export const hasRequisites = (items: readonly OnecCatalogItem[]): boolean =>
    items.some(item => Boolean(item.inn || item.kpp));

/** ИНН и КПП одной строкой. */
export const requisitesOf = (item: OnecCatalogItem): string =>
    [item.inn, item.kpp].filter(Boolean).join(' / ') || '—';
