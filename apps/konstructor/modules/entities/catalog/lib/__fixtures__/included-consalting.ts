import type { Catalog } from '../../model/types';

/** Каталог, где перечисленные комплекты включают консалтинг без доплаты (в БД это связь комплекта с услугой) */
export const withIncludedConsalting = (catalog: Catalog, included: Record<string, string[]>): Catalog => ({
    ...catalog,
    complects: {
        ...catalog.complects,
        byCode: Object.fromEntries(
            Object.entries(catalog.complects.byCode).map(([code, complect]) => {
                const consalting = included[code];
                return [code, consalting ? { ...complect, defaults: { ...complect.defaults, consalting } } : complect];
            }),
        ),
    },
});
