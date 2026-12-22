import type { Catalog, KComplect } from '../../catalog';
import { defaultComposition, type Composition } from '../model/types';
import { isMaximumComplect, maximumSet } from './maximum-set.util';
import { withClientRegion } from './regions-edit';
import { union } from './utils';

/** «... Дополнительные материалы» (вес 0) идут вместе со своим справочником, как при отметке блока */
const linkedZeroWeightChildren = (codes: readonly string[], catalog: Catalog): string[] =>
    codes.flatMap(code =>
        (catalog.infoblocks[code]?.children ?? []).filter(child => catalog.infoblocks[child]?.weight === 0),
    );

/**
 * Весь набор «Максимума» в составе: блоки набора вместе с их «Доп. материалами»
 * и каждая ЭР набора отдельно. Остальное в составе остаётся как было: LT, СТАР,
 * консалтинг, бесплатные блоки, регионы, блоки сверх набора, пакеты ЭР. ЭР,
 * которую уже покрывает активный пакет, в отдельные не дублируется (вес
 * считался бы дважды).
 */
export const withMaximumSet = (composition: Composition, catalog: Catalog): Composition => {
    const set = maximumSet(catalog);
    return {
        ...composition,
        infoblocks: union(composition.infoblocks, set.infoblocks, linkedZeroWeightChildren(set.infoblocks, catalog)),
        ers: union(
            composition.ers,
            set.ers.filter(code => !composition.ersInPacket.includes(code)),
        ),
    };
};

/**
 * Умолчания комплекта без региона клиента: наполнение комплекта из БД, у
 * «Максимума» к нему добавляется весь его набор (в БД у «Максимума» наполнение
 * пустое). Для остальных комплектов это ровно defaultComposition.
 */
export const complectDefaultComposition = (complect: KComplect, catalog: Catalog): Composition => {
    const defaults = defaultComposition(complect);
    return isMaximumComplect(complect) ? withMaximumSet(defaults, catalog) : defaults;
};

/**
 * Состав комплекта по умолчанию при новом выборе комплекта: умолчания комплекта
 * (у «Максимума» весь набор) и регион клиента, если блок региона в составе.
 * Восстановленные слепки сюда не ходят: их состав берётся из слепка.
 */
export const defaultCompositionFor = (
    complect: KComplect,
    catalog: Catalog,
    regionCode: string | null | undefined,
): Composition => withClientRegion(complectDefaultComposition(complect, catalog), regionCode);

/**
 * Состав менеджера переезжает на новый комплект (переход с сохранением состава
 * на экране «Комплект» и кнопка «Выбрать» подсказки): меняется только комплект.
 * Нажатие на «Максимум» всегда отмечает весь его набор: к составу менеджера
 * добавляются блоки и ЭР набора, регион клиента встаёт под блок региона, если
 * регионов ещё нет. Остальные комплекты получают состав как есть.
 */
export const keptCompositionFor = (
    composition: Composition,
    complect: KComplect,
    catalog: Catalog,
    regionCode: string | null | undefined,
): Composition => {
    const moved = { ...composition, complectCode: complect.code };
    return isMaximumComplect(complect) ? withClientRegion(withMaximumSet(moved, catalog), regionCode) : moved;
};
