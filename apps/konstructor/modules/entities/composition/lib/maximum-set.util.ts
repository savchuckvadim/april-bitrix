import type { Catalog, KComplect } from '../../catalog';
import { getComplectRuleFlags } from '../../catalog';

/**
 * Библиотеки, которые входят в «Большую библиотеку бухгалтера и кадрового
 * работника» (bbb): Бухгалтерия предприятия, Бюджетные организации, Кадры. В
 * «Максимум» считается только bbb, они нет. Решение владельца 21.12.2026. В
 * каталоге связь «вмещает» не передаётся (parent и children у блоков пустые),
 * поэтому список кодов задан здесь.
 */
export const BBB_INCLUDED_LIBRARIES: readonly string[] = ['bcompany', 'bb', 'bkk'];

/**
 * Блоки вне «Максимума» по правилам Гаранта на декабрь 2026 (лист «Правила
 * формирования комплектов»): «Справочник промышленника» (sprom) и «Справочник
 * строителя» (buildspec). Туда же правила относят «Законодательство Республики
 * Беларусь»: такого блока в каталоге пока нет, появится — его код дописывается
 * в этот список.
 */
export const MAXIMUM_EXCLUDED_BLOCKS: readonly string[] = ['sprom', 'buildspec'];

export interface MaximumSet {
    infoblocks: string[];
    ers: string[];
}

/** «Гарант-Максимум»: комплект, вес которого допустим не меньше эталона */
export const isMaximumComplect = (complect: Pick<KComplect, 'code'>): boolean =>
    Boolean(getComplectRuleFlags(complect).weightAtLeast);

/**
 * Набор «Максимума» (решение владельца 21.12.2026, правила Гаранта на декабрь
 * 2026): все платные блоки каталога (группы типа infoblocks) минус библиотеки
 * внутри bbb и блоки из MAXIMUM_EXCLUDED_BLOCKS, плюс каждая платная ЭР
 * отдельно. Не входят: пакеты ЭР (у них есть children), бесплатные блоки
 * (подключаются по желанию клиента), консалтинг («Премиум», «Советы
 * экспертов»), LT и СТАР: это другие группы каталога (consalting, lt, star) и
 * отдельные поля состава. Одним набором пользуются и опознание «ваш набор =
 * Максимум», и наполнение «Максимума» при выборе комплекта.
 */
export const maximumSet = (catalog: Catalog): MaximumSet => {
    // в набор не входят: бесплатные, «Отображается = нет» (их у универсальных
    // не отметить, например «Интернет-семинары» Юриста) и блоки веса 0
    // («... Дополнительные материалы» идут вместе со своим справочником)
    const blocks = Object.values(catalog.infoblocks).filter(
        block =>
            !block.isFree &&
            block.isShowing !== false &&
            block.weight > 0 &&
            !MAXIMUM_EXCLUDED_BLOCKS.includes(block.code),
    );
    return {
        infoblocks: blocks
            .filter(block => block.groupType === 'infoblocks' && !BBB_INCLUDED_LIBRARIES.includes(block.code))
            .map(block => block.code),
        ers: blocks.filter(block => block.groupType === 'er' && !block.children.length).map(block => block.code),
    };
};
