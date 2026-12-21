import type { Catalog, KComplect } from '../../catalog';
import { getComplectRuleFlags } from '../../catalog';
import { defaultComposition, type Composition, type CompositionCtx } from '../model/types';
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
 * Состав отличается от наполнения комплекта по умолчанию хоть одним полем:
 * блоки, ЭР, пакеты ЭР, LT, пакеты LT-other, бесплатные блоки, СТАР, академия,
 * консалтинг. Регионы не считаются: их задаёт клиент, а не комплект.
 */
export const isCompositionCustomized = (composition: Composition, complect: KComplect): boolean => {
    const defaults = defaultComposition(complect);
    return !(
        sameSet(composition.infoblocks, defaults.infoblocks) &&
        sameSet(composition.ers, defaults.ers) &&
        sameSet(composition.erPackets, defaults.erPackets) &&
        sameSet(composition.ersInPacket, defaults.ersInPacket) &&
        sameSet(composition.lt, defaults.lt) &&
        sameSet(composition.ltInPacket, defaults.ltInPacket) &&
        sameSet(composition.freeBlocks, defaults.freeBlocks) &&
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
 */
export const shouldKeepCompositionOnComplectChange = (
    composition: Composition | null | undefined,
    from: KComplect | null | undefined,
    to: KComplect,
): boolean =>
    Boolean(
        composition &&
            from &&
            from.type === 'universal' &&
            to.type === 'universal' &&
            !isCompositionEmpty(composition) &&
            isCompositionCustomized(composition, from),
    );

const regularUniversals = (catalog: Catalog): KComplect[] =>
    catalog.complects.universal.filter(complect => !getComplectRuleFlags(complect).weightAtLeast);

/**
 * Комплект универсальной линейки, под который подходят отмеченные блоки по
 * весу. «Максимум» никогда не предлагается и в подбор не входит: что такое его
 * «повторяющиеся блоки», каталог не говорит, а вес у него 0. Выбран «Максимум»:
 * подсказка только когда блоков явно мало, то есть вес меньше веса самого
 * тяжёлого обычного комплекта. Выбран обычный: ближайший меньший по весу.
 * null: блоков нет, вес меньше самого лёгкого комплекта или подсказывать нечего.
 */
export const fitUniversalComplect = (composition: Composition, ctx: CompositionCtx): KComplect | null => {
    if (ctx.complect.type !== 'universal' || !hasMarkedBlocks(composition)) return null;
    const regular = regularUniversals(ctx.catalog);
    const weight = compositionWeight(composition, ctx);
    if (getComplectRuleFlags(ctx.complect).weightAtLeast) {
        const heaviest = Math.max(0, ...regular.map(complect => complect.weight));
        if (weight >= heaviest) return null;
    }
    return pickUniversalComplect(weight, regular);
};
