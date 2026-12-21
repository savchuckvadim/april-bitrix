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
 * Библиотеки, которые входят в «Большую библиотеку бухгалтера и кадрового
 * работника» (bbb): Бухгалтерия предприятия, Бюджетные организации, Кадры. В
 * «Максимум» считается только bbb, они нет. Решение владельца 21.12.2026. В
 * каталоге связь «вмещает» не передаётся (parent и children у блоков пустые),
 * поэтому список кодов задан здесь.
 */
export const BBB_INCLUDED_LIBRARIES: readonly string[] = ['bcompany', 'bb', 'bkk'];

export interface MaximumSet {
    infoblocks: string[];
    ers: string[];
}

/**
 * Набор «Максимума» (решение владельца 21.12.2026): все платные блоки каталога
 * (группы типа infoblocks) минус библиотеки внутри bbb, плюс каждая платная ЭР
 * отдельно. Не входят: пакеты ЭР (у них есть children), бесплатные блоки,
 * консалтинг («Премиум», «Советы экспертов»), LT и СТАР: это другие группы
 * каталога (consalting, lt, star) и отдельные поля состава.
 */
export const maximumSet = (catalog: Catalog): MaximumSet => {
    // в набор не входят: бесплатные, «Отображается = нет» (их у универсальных
    // не отметить, например «Интернет-семинары» Юриста) и блоки веса 0
    // («... Дополнительные материалы» идут вместе со своим справочником)
    const blocks = Object.values(catalog.infoblocks).filter(
        block => !block.isFree && block.isShowing !== false && block.weight > 0,
    );
    return {
        infoblocks: blocks
            .filter(block => block.groupType === 'infoblocks' && !BBB_INCLUDED_LIBRARIES.includes(block.code))
            .map(block => block.code),
        ers: blocks.filter(block => block.groupType === 'er' && !block.children.length).map(block => block.code),
    };
};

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
 * Комплект универсальной линейки, под который подходят отмеченные блоки.
 * Отмечен весь набор «Максимума» (maximumSet): это «Максимум» (если он уже
 * выбран, подсказки нет). Иначе вес решает среди обычных комплектов: ближайший
 * меньший; выбран «Максимум» с неполным набором: подсказка только когда вес
 * меньше веса самого тяжёлого обычного, иначе молчим. null: блоков нет, вес
 * меньше самого лёгкого комплекта или подсказывать нечего.
 */
export const fitUniversalComplect = (composition: Composition, ctx: CompositionCtx): KComplect | null => {
    if (ctx.complect.type !== 'universal' || !hasMarkedBlocks(composition)) return null;
    const { catalog } = ctx;
    const maximum = catalog.complects.universal.find(complect => getComplectRuleFlags(complect).weightAtLeast);
    const isMaximumSelected = Boolean(maximum && ctx.complect.code === maximum.code);

    if (maximum && coversMaximum(composition, catalog)) return isMaximumSelected ? null : maximum;

    const regular = regularUniversals(catalog);
    const weight = compositionWeight(composition, ctx);
    if (isMaximumSelected) {
        const heaviest = Math.max(0, ...regular.map(complect => complect.weight));
        if (weight >= heaviest) return null;
    }
    return pickUniversalComplect(weight, regular);
};
