import { PLACES_TEXT as TEXT } from '../../consts/app-widgets.const';
import type { WidgetCatalog } from '../../model';

/** Место в списке и в чипе. */
export interface PlaceOption {
    code: string;
    /** Русское название; места нет в справочнике — `null`. */
    name: string | null;
    missingScope: string | null;
}

export interface PlaceGroup {
    key: string;
    title: string;
    places: PlaceOption[];
}

type PlacesCatalog = Pick<WidgetCatalog, 'places' | 'placeSections'>;

/** Код места Битрикс24: заглавные латинские, цифры и «_». */
const PLACE_CODE = /^[A-Z][A-Z0-9_]*$/;

/** Место по коду; не из справочника — без названия. */
export const placeOption = (
    { places }: Pick<WidgetCatalog, 'places'>,
    code: string,
): PlaceOption => {
    const known = places.find(place => place.code === code);
    return {
        code,
        name: known?.name ?? null,
        missingScope: known?.missingScope ?? null,
    };
};

/** Как назвать место: по-русски, а не из справочника — кодом. */
export const placeTitle = ({
    name,
    code,
}: Pick<PlaceOption, 'name' | 'code'>): string => name ?? code;

/**
 * Места по группам: рекомендуемые, затем разделы сервера, затем выбранные
 * места не из справочника. Каждое место — один раз, пустых групп нет.
 */
export const placeGroups = (
    catalog: PlacesCatalog,
    recommended: readonly string[],
    selected: readonly string[],
): PlaceGroup[] => {
    const shown = new Set(recommended);
    const listed = new Set([
        ...recommended,
        ...catalog.places.map(place => place.code),
    ]);
    const options = (codes: Iterable<string>): PlaceOption[] =>
        Array.from(codes, code => placeOption(catalog, code));

    return [
        {
            key: 'recommended',
            title: TEXT.recommended,
            places: options(shown),
        },
        ...catalog.placeSections.map(({ code, title }) => ({
            key: `section-${code}`,
            title,
            places: options(
                catalog.places
                    .filter(
                        place =>
                            place.section === code && !shown.has(place.code),
                    )
                    .map(place => place.code),
            ),
        })),
        {
            key: 'custom',
            title: TEXT.custom,
            places: options(selected.filter(code => !listed.has(code))),
        },
    ].filter(group => group.places.length > 0);
};

const normalize = (text: string): string =>
    text.toLowerCase().replace(/ё/g, 'е');

/** Поиск по названию и коду: в месте должны найтись все слова запроса. */
export const filterPlaceGroups = (
    groups: readonly PlaceGroup[],
    query: string,
): PlaceGroup[] => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return groups
        .map(group => ({
            ...group,
            places: group.places.filter(({ name, code }) => {
                const text = normalize(`${name ?? ''} ${code}`);
                return words.every(word => text.includes(word));
            }),
        }))
        .filter(group => group.places.length > 0);
};

/**
 * Код, который можно добавить из строки поиска: похож на код места и в
 * списке его ещё нет. groups — все места, без поиска.
 */
export const customPlaceCode = (
    groups: readonly PlaceGroup[],
    query: string,
): string | null => {
    const code = query.trim().toUpperCase();
    if (!PLACE_CODE.test(code)) return null;
    const listed = groups.some(group =>
        group.places.some(place => place.code === code),
    );
    return listed ? null : code;
};

/** Выбрано — убрать, не выбрано — добавить; порядок остальных прежний. */
export const togglePlace = (
    selected: readonly string[],
    code: string,
): string[] =>
    selected.includes(code)
        ? selected.filter(item => item !== code)
        : [...selected, code];

/** Предупреждения о выбранных местах, на которые нет права: по одному на право. */
export const scopeWarnings = (places: readonly PlaceOption[]): string[] => {
    const namesByScope = new Map<string, string[]>();
    places.forEach(place => {
        if (place.missingScope === null) return;
        const names = namesByScope.get(place.missingScope) ?? [];
        namesByScope.set(place.missingScope, [
            ...names,
            `«${placeTitle(place)}»`,
        ]);
    });
    return Array.from(namesByScope, ([scope, names]) =>
        TEXT.scopeWarning(names.join(', '), scope),
    );
};
