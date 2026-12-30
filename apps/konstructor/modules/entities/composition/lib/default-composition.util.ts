import type { Catalog, KComplect } from '../../catalog';
import { defaultComposition, type Composition } from '../model/types';
import { hasAllRegions, withAllRegions } from './all-regions.util';
import { isMaximumFamilyComplect, isMaximumRussiaComplect, maximumSet } from './maximum-set.util';
import { withClientRegion } from './regions-edit';
import { freeCompanionsFor } from './rules/free-companions';
import { linkedZeroWeightChildren } from './rules/infoblock-links';
import { union } from './utils';

/**
 * Весь набор «Максимума» в составе: блоки набора вместе с их «Доп. материалами»
 * и каждая ЭР набора отдельно. Добавленные блоки ставят своих бесплатных
 * спутников (freeCompanionsFor: онлайн-архивы, «Гарант ЧекФарм»), как при ручной
 * отметке тех же блоков по правилам: в режиме «Без правил» ручная отметка
 * спутников не ставит, здесь тоже. Спутник ставится, только если он есть в
 * каталоге. Остальное в составе остаётся как было: LT, СТАР, консалтинг, прочие
 * бесплатные блоки, регионы, блоки сверх набора, пакеты ЭР. ЭР, которую уже
 * покрывает активный пакет, в отдельные не дублируется (вес считался бы дважды).
 */
export const withMaximumSet = (composition: Composition, catalog: Catalog): Composition => {
    const set = maximumSet(catalog);
    const added = set.infoblocks.filter(code => !composition.infoblocks.includes(code));
    const companions =
        composition.mode === 'free'
            ? []
            : freeCompanionsFor(added).filter(code => Boolean(catalog.infoblocks[code]));
    return {
        ...composition,
        infoblocks: union(composition.infoblocks, set.infoblocks, linkedZeroWeightChildren(set.infoblocks, catalog)),
        ers: union(
            composition.ers,
            set.ers.filter(code => !composition.ersInPacket.includes(code)),
        ),
        freeBlocks: union(composition.freeBlocks, companions),
    };
};

/**
 * Умолчания комплекта без регионов: наполнение комплекта из БД, у семейства
 * «Максимум» к нему добавляется весь набор «Максимума» (в БД у «Максимума»
 * наполнение пустое). Для остальных комплектов это ровно defaultComposition.
 */
export const complectDefaultComposition = (complect: KComplect, catalog: Catalog): Composition => {
    const defaults = defaultComposition(complect);
    return isMaximumFamilyComplect(complect) ? withMaximumSet(defaults, catalog) : defaults;
};

/**
 * Регионы комплекта: у «Максимум. Вся Россия» все регионы каталога (регион
 * клиента первым), у остальных регион клиента, если блок региона в составе, а
 * регионов ещё нет.
 */
const withComplectRegions = (
    composition: Composition,
    complect: KComplect,
    catalog: Catalog,
    regionCode: string | null | undefined,
): Composition =>
    isMaximumRussiaComplect(complect)
        ? withAllRegions(composition, catalog, regionCode)
        : withClientRegion(composition, regionCode);

/**
 * Состав комплекта по умолчанию при новом выборе комплекта: умолчания комплекта
 * (у семейства «Максимум» весь набор) и регионы комплекта (withComplectRegions).
 * Восстановленные слепки сюда не ходят: их состав берётся из слепка.
 */
export const defaultCompositionFor = (
    complect: KComplect,
    catalog: Catalog,
    regionCode: string | null | undefined,
): Composition => withComplectRegions(complectDefaultComposition(complect, catalog), complect, catalog, regionCode);

/**
 * Уход с «Максимум. Вся Россия» на другой комплект: все регионы поставил
 * комплект, вместе с ним они и уходят, остаётся регион клиента. Иначе «Максимум»
 * по цене одного региона печатал бы в документах законодательство всей России.
 * Если менеджер менял перечень (регионы в составе не все), он остаётся как есть.
 */
const withoutComplectRegions = (
    composition: Composition,
    target: KComplect,
    catalog: Catalog,
    regionCode: string | null | undefined,
): Composition => {
    const isLeaving =
        isMaximumRussiaComplect({ code: composition.complectCode }) && !isMaximumRussiaComplect(target);
    if (!isLeaving || !regionCode || !hasAllRegions(composition, catalog)) return composition;
    return { ...composition, regions: [regionCode], regionsUnweighted: [] };
};

/**
 * Состав менеджера переезжает на новый комплект (переход с сохранением состава
 * на экране «Комплект» и кнопка «Выбрать» подсказки): меняется только комплект.
 * Нажатие на «Максимум» всегда отмечает весь его набор: к составу менеджера
 * добавляются блоки и ЭР набора, регион клиента встаёт под блок региона, если
 * регионов ещё нет. «Максимум. Вся Россия» так же добавляет набор и все регионы
 * каталога; при уходе с неё все регионы сменяет регион клиента. Остальные
 * комплекты получают состав как есть.
 */
export const keptCompositionFor = (
    composition: Composition,
    complect: KComplect,
    catalog: Catalog,
    regionCode: string | null | undefined,
): Composition => {
    const moved = {
        ...withoutComplectRegions(composition, complect, catalog, regionCode),
        complectCode: complect.code,
    };
    return isMaximumFamilyComplect(complect)
        ? withComplectRegions(withMaximumSet(moved, catalog), complect, catalog, regionCode)
        : moved;
};

/**
 * Повторное нажатие на уже выбранный комплект. «Максимум» снова отмечает весь
 * набор, «Максимум. Вся Россия» ещё и все регионы: тем же объединением, что при
 * переходе (keptCompositionFor). null: состав не меняется, нажатие идёт прежним
 * путём (остальные комплекты).
 */
export const reselectedComplectComposition = (
    composition: Composition,
    complect: KComplect,
    catalog: Catalog,
    regionCode: string | null | undefined,
): Composition | null =>
    isMaximumFamilyComplect(complect) ? keptCompositionFor(composition, complect, catalog, regionCode) : null;
