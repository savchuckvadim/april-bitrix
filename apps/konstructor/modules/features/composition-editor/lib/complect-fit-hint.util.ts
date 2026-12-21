import type { KComplect } from '@/modules/entities/catalog';
import {
    fitUniversalComplect,
    type Composition,
    type CompositionCtx,
} from '@/modules/entities/composition';

/** Отмеченные блоки подходят другому комплекту универсальной линейки, чем выбранный */
export interface ComplectFitHint {
    current: KComplect;
    target: KComplect;
}

/**
 * Тихая подсказка соответствия: комплекты универсальной линейки ставятся по
 * весу блоков, но менеджер выбирает комплект кнопкой, а блоки отмечает
 * отдельно. Расхождение не ошибка: комплект сам не меняется, менеджеру
 * предлагают перейти или оставить как есть. null: комплект подходит, блоков
 * нет (счёт без наполнения) или линейка не универсальная.
 */
export const describeComplectFit = (
    composition: Composition,
    ctx: CompositionCtx,
): ComplectFitHint | null => {
    const target = fitUniversalComplect(composition, ctx);
    if (!target || target.code === ctx.complect.code) return null;
    return { current: ctx.complect, target };
};

export const formatComplectFit = (hint: ComplectFitHint): string =>
    `Отмеченные блоки соответствуют «${hint.target.title}», выбран «${hint.current.title}»`;

/** Ключ скрытия «Оставить»: подсказка для этой пары комплектов в этой строке больше не показывается */
export const complectFitKey = (rowKey: string, hint: ComplectFitHint): string =>
    `${rowKey}|${hint.current.code}|${hint.target.code}`;
