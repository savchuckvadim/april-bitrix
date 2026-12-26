import type { RowSet } from '../../row-set/model/types';

/** Сборка для сравнения: регион и наборы строк. */
export interface BuildLike {
    regionCode: string | null;
    general: RowSet;
    alternative: RowSet[];
}

/** Объект с отсортированными ключами и без undefined: порядок полей не влияет на сравнение. */
const canonical = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(canonical);
    if (typeof value === 'object' && value !== null) {
        return Object.fromEntries(
            Object.entries(value)
                .filter(([, item]) => item !== undefined)
                .sort(([left], [right]) => left.localeCompare(right))
                .map(([key, item]) => [key, canonical(item)]),
        );
    }
    return value;
};

const projectSet = (set: RowSet) => ({
    kind: set.kind,
    collapsed: set.collapsed,
    totalPrice: set.totalPrice ?? null,
    rows: set.rows.map(row => ({
        role: row.role,
        productType: row.productType,
        refs: row.refs,
        names: row.names,
        price: row.price,
        composition: row.composition ?? null,
        isFree: row.isFree ?? false,
    })),
});

const fingerprint = (build: BuildLike): string =>
    JSON.stringify(
        canonical({
            regionCode: build.regionCode,
            general: projectSet(build.general),
            alternative: build.alternative.map(projectSet),
        }),
    );

/**
 * Две сборки совпадают: тот же регион и те же строки (товар, поставка, договор,
 * цены, скидки, наполнение). Ключи строк и идентификаторы наборов не сравниваются:
 * они случайны и от содержимого не зависят.
 */
export const isSameBuild = (left: BuildLike, right: BuildLike): boolean =>
    fingerprint(left) === fingerprint(right);

/** Два набора совпадают по тем же правилам, что сборки: строки, цены, скидки, наполнение. */
export const isSameSet = (left: RowSet, right: RowSet): boolean =>
    JSON.stringify(canonical(projectSet(left))) === JSON.stringify(canonical(projectSet(right)));
