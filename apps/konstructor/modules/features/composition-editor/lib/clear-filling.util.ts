import type { Composition } from '@/modules/entities/composition';

/** Последняя очистка: состав до неё и после */
export interface ClearedFilling {
    before: Composition;
    after: Composition;
}

/**
 * Можно ли вернуть очищенное: текущий состав — тот самый объект, который
 * записала очистка. Любое действие менеджера, переход на другой комплект или
 * другую строку даёт новый объект состава, и возврат пропадает.
 */
export const canRestoreFilling = (
    cleared: ClearedFilling | null,
    composition: Composition | null,
): cleared is ClearedFilling => cleared !== null && cleared.after === composition;
