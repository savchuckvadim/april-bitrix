import type { ComboboxOption } from '@workspace/april-ui/fields';
import type {
    OnecColumnOptions,
    OnecItemRef,
    OnecMappingColumn,
    OnecPickItem,
} from '../model';

/** Значение варианта выбора: справочник и ключ элемента. */
export const refValue = (ref: Pick<OnecItemRef, 'catalog' | 'itemKey'>): string =>
    JSON.stringify([ref.catalog, ref.itemKey]);

/** Один и тот же элемент (или оба пусты: `null` и не пришедшее с бэка поле равны). */
export const sameRef = (
    a: OnecItemRef | null | undefined,
    b: OnecItemRef | null | undefined,
): boolean => {
    if (a == null || b == null) return a == null && b == null;
    return a.catalog === b.catalog && a.itemKey === b.itemKey;
};

/** Имя элемента для показа: 1С кладёт в имена табуляции по краям. */
export const refLabel = (ref: Pick<OnecItemRef, 'name'>): string =>
    ref.name.trim() || '(без имени)';

/** Ссылка без признака папки. */
const toRef =(item: OnecPickItem): OnecItemRef => ({
    catalog: item.catalog,
    itemKey: item.itemKey,
    guid: item.guid,
    code: item.code,
    name: item.name,
    removed: item.removed,
});

/** Подпись справа от имени: код; при выборе из нескольких справочников ещё и справочник. */
const optionHint = (item: OnecPickItem, manyCatalogs: boolean): string | undefined => {
    const code = item.code ? `код ${item.code}` : null;
    if (manyCatalogs) return [item.catalog, code].filter(Boolean).join(' · ');
    return code ?? undefined;
};

/** Пустые варианты — пока справочники грузятся. */
export const EMPTY_COLUMN_OPTIONS: OnecColumnOptions = { options: [], refs: new Map() };

/**
 * Варианты выбора колонки из элементов её справочников. Папки и удалённые
 * не предлагаются: бэк не примет папку, удалённый элемент выбирать незачем.
 */
export const buildColumnOptions = (
    column: OnecMappingColumn,
    itemsByCatalog: Readonly<Record<string, readonly OnecPickItem[]>>,
): OnecColumnOptions => {
    const manyCatalogs = column.catalogs.length > 1;
    const options: ComboboxOption[] = [];
    const refs = new Map<string, OnecItemRef>();
    for (const catalog of column.catalogs) {
        for (const item of itemsByCatalog[catalog] ?? []) {
            if (item.isFolder || item.removed) continue;
            const value = refValue(item);
            refs.set(value, toRef(item));
            options.push({
                value,
                label: refLabel(item),
                hint: optionHint(item, manyCatalogs),
                keywords: [item.code, item.guid].filter((word): word is string => Boolean(word)),
            });
        }
    }
    return { options, refs };
};

/** Справочники вкладки, в которых нет ни одного элемента: выгрузку ещё не загружали. */
export const emptyCatalogs = (
    catalogs: readonly string[],
    itemsByCatalog: Readonly<Record<string, readonly OnecPickItem[]>>,
): string[] => catalogs.filter(catalog => (itemsByCatalog[catalog]?.length ?? 0) === 0);
