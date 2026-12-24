import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';

/** Шаги, на которых меняется сборка сделки. */
export const BUILD_STEPS = [ROUTE_KONSTRUCTOR.PARAMS, ROUTE_KONSTRUCTOR.COMPLECT, ROUTE_KONSTRUCTOR.PRICES] as const;
export type BuildStep = (typeof BUILD_STEPS)[number];

/**
 * Уход «домой» сохраняет сборку, как «Далее: Документ», только с шагов сборки.
 * «Новый вариант», не дошедший до «Цен», не сохраняется: менеджер передумал, а
 * недобранный комплект заменил бы товары сделки и завёл лишний вариант. Сборка
 * остаётся в памяти, вернуться к ней можно.
 */
export const isSavedOnLeave = (step: BuildStep | null, isNewVariantPending: boolean): boolean =>
    step !== null && (!isNewVariantPending || step === ROUTE_KONSTRUCTOR.PRICES);
