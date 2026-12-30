import type { Catalog, KComplect } from '../../catalog';
import type { Composition, CompositionCtx } from '../model/types';
import { hasAllRegions } from './all-regions.util';
import { complectDefaultComposition } from './default-composition.util';
import {
    isMaximumComplect,
    isMaximumFamilyComplect,
    isMaximumRussiaComplect,
    maximumSet,
} from './maximum-set.util';
import { freeCompanionOf, freeCompanionsFor } from './rules/free-companions';
import { compositionWeight, pickUniversalComplect } from './weight';

const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
    a.length === b.length && a.every(code => b.includes(code));

/** Отмечен хотя бы один блок наполнения (инфоблок, ЭР, пакет ЭР) */
export const hasMarkedBlocks = (composition: Composition): boolean =>
    Boolean(composition.infoblocks.length || composition.ers.length || composition.erPackets.length);

/** В составе нет ничего, что собрал менеджер: ни блоков, ни LT, ни СТАР, ни академии и прочего */
const isCompositionEmpty = (composition: Composition): boolean =>
    !hasMarkedBlocks(composition) &&
    !composition.ersInPacket.length &&
    !composition.lt.length &&
    !composition.ltInPacket.length &&
    !composition.ltOther.length &&
    !composition.freeBlocks.length &&
    !composition.star &&
    !composition.academy &&
    !composition.consalting;

/**
 * Бесплатные блоки для сравнения с умолчаниями. Спутник, которого без платного
 * блока не бывает («Гарант ЧекФарм»), сам по себе правкой не считается: иначе
 * «Максимум» из сделки, сохранённой до его появления, выглядел бы изменённым.
 */
const comparableFreeBlocks = (codes: readonly string[]): string[] =>
    codes.filter(code => !freeCompanionOf(code)?.needsParent);

/**
 * Платный блок в составе, а такого спутника при нём нет: менеджер снял
 * «Гарант ЧекФарм» или сделка сохранена до его появления.
 */
const lacksBoundCompanion = (composition: Composition, catalog: Catalog): boolean =>
    freeCompanionsFor(composition.infoblocks).some(
        code =>
            Boolean(freeCompanionOf(code)?.needsParent && catalog.infoblocks[code]) &&
            !composition.freeBlocks.includes(code),
    );

/**
 * Состав отличается от наполнения комплекта по умолчанию хоть одним полем:
 * блоки, ЭР, пакеты ЭР, LT, пакеты LT-other, бесплатные блоки, СТАР, академия,
 * консалтинг. Регионы не считаются: их задаёт клиент, а у «Максимум. Вся
 * Россия» сам комплект. У семейства «Максимум» умолчание — весь его набор
 * (complectDefaultComposition).
 */
export const isCompositionCustomized = (composition: Composition, complect: KComplect, catalog: Catalog): boolean => {
    const defaults = complectDefaultComposition(complect, catalog);
    return !(
        sameSet(composition.infoblocks, defaults.infoblocks) &&
        sameSet(composition.ers, defaults.ers) &&
        sameSet(composition.erPackets, defaults.erPackets) &&
        sameSet(composition.ersInPacket, defaults.ersInPacket) &&
        sameSet(composition.lt, defaults.lt) &&
        sameSet(composition.ltInPacket, defaults.ltInPacket) &&
        sameSet(comparableFreeBlocks(composition.freeBlocks), comparableFreeBlocks(defaults.freeBlocks)) &&
        composition.ltOther.length === 0 &&
        composition.star === defaults.star &&
        composition.academy === defaults.academy &&
        composition.consalting === defaults.consalting
    );
};

/**
 * Нажатие на комплект на экране «Комплект»: состав сохраняется целиком, если
 * оба комплекта универсальной линейки и менеджер что-то собрал сверх умолчаний
 * прежнего комплекта. Пустой или умолчательный состав, а также переход между
 * линейками (ПРОФ и Универсал): наполнение нового комплекта по умолчанию.
 * Переход на «Максимум» с сохранённым составом добавляет к нему весь набор
 * «Максимума» (keptCompositionFor в rebuildRowWithRefs). Между «Максимум» и
 * «Максимум. Вся Россия» набор общий: снятый «Гарант ЧекФарм» остаётся снятым,
 * хотя правкой наполнения и не считается.
 */
export const shouldKeepCompositionOnComplectChange = (
    composition: Composition | null | undefined,
    from: KComplect | null | undefined,
    to: KComplect,
    catalog: Catalog,
): boolean =>
    Boolean(
        composition &&
            from &&
            from.type === 'universal' &&
            to.type === 'universal' &&
            !isCompositionEmpty(composition) &&
            (isCompositionCustomized(composition, from, catalog) ||
                (isMaximumFamilyComplect(from) &&
                    isMaximumFamilyComplect(to) &&
                    lacksBoundCompanion(composition, catalog))),
    );

const regularUniversals = (catalog: Catalog): KComplect[] =>
    catalog.complects.universal.filter(complect => !isMaximumFamilyComplect(complect));

/** Отмечен весь набор «Максимума»; лишнее сверх набора (входящие в bbb, LT, СТАР, консалтинг) не мешает */
const coversMaximum = (composition: Composition, catalog: Catalog): boolean => {
    const set = maximumSet(catalog);
    if (!set.infoblocks.length) return false;
    return (
        set.infoblocks.every(code => composition.infoblocks.includes(code)) &&
        set.ers.every(code => composition.ers.includes(code))
    );
};

/**
 * Комплект семейства «Максимум» под отмеченный набор: весь набор и все регионы
 * каталога — «Максимум. Вся Россия», весь набор без всех регионов — «Максимум».
 * Нет «Всей России» в каталоге: всегда «Максимум». null: набор неполный.
 */
const fitMaximumFamily = (composition: Composition, catalog: Catalog): KComplect | null => {
    const { universal } = catalog.complects;
    const maximum = universal.find(isMaximumComplect);
    const russia = universal.find(isMaximumRussiaComplect);
    if (!(maximum || russia) || !coversMaximum(composition, catalog)) return null;
    return (russia && hasAllRegions(composition, catalog) ? russia : maximum) ?? null;
};

/**
 * Комплект универсальной линейки, под который подходят отмеченные блоки.
 * Отмечен весь набор «Максимума» (maximumSet): это комплект семейства «Максимум»
 * (fitMaximumFamily; если он уже выбран, подсказки нет). Иначе вес решает среди
 * обычных комплектов: ближайший меньший; выбран комплект семейства «Максимум» с
 * неполным набором: подсказка только когда вес меньше веса самого тяжёлого
 * обычного, иначе молчим. null: блоков нет, вес меньше самого лёгкого комплекта
 * или подсказывать нечего.
 */
export const fitUniversalComplect = (composition: Composition, ctx: CompositionCtx): KComplect | null => {
    if (ctx.complect.type !== 'universal' || !hasMarkedBlocks(composition)) return null;
    const { catalog, complect: selected } = ctx;

    const maximumFit = fitMaximumFamily(composition, catalog);
    if (maximumFit) return maximumFit.code === selected.code ? null : maximumFit;

    const regular = regularUniversals(catalog);
    const weight = compositionWeight(composition, ctx);
    if (isMaximumFamilyComplect(selected)) {
        const heaviest = Math.max(0, ...regular.map(complect => complect.weight));
        if (weight >= heaviest) return null;
    }
    return pickUniversalComplect(weight, regular);
};
