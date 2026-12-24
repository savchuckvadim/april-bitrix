import oldInit from './oldinit.json';
import { catalogFromOldInit } from '../adapters/from-oldinit';
import type { Catalog, KComplect } from '../../model/types';

const base = catalogFromOldInit(oldInit);

/** «Максимум. Вся Россия», как её заводят в админке: вес и флаги «Максимума», АБС 36, номер 21 */
export const maximumRussiaComplect: KComplect = {
    ...base.complects.byCode['maximum']!,
    code: 'maximumRussia',
    order: 21,
    title: 'Гарант-Максимум. Вся Россия',
    fullTitle: 'Гарант-Максимум. Вся Россия',
    shortTitle: 'Гарант-Максимум. Вся Россия',
    abs: 36,
};

/** Каталог с дополнительными комплектами универсальной линейки в заданном порядке */
export const withUniversals = (catalog: Catalog, universal: KComplect[]): Catalog => ({
    ...catalog,
    complects: {
        ...catalog.complects,
        universal,
        byCode: {
            ...catalog.complects.byCode,
            ...Object.fromEntries(universal.map(complect => [complect.code, complect])),
        },
    },
});

/** Каталог старого init плюс комплект «Максимум. Вся Россия» */
export const maximumRussiaCatalog: Catalog = withUniversals(base, [
    ...base.complects.universal,
    maximumRussiaComplect,
]);

export const allRegionCodes: string[] = base.regions.items.map(region => region.code);
