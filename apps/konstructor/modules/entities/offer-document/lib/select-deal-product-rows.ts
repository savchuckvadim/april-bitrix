import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import {
    rejectedSaleBlocker,
    selectComplectMode,
    selectIsSaleLoading,
    selectIsSaleUnknown,
} from '../../complect-variant';
import { VARIANTS_RELOAD_HINT } from '../../complect-variant/lib/reload-hint';
import { COMPLECT_MODE } from '../../complect-variant/model/dto';
import { buildDealProductRows, type DealProductRowsResult } from './build-deal-product-rows';
import { selectModeVariantsInput } from './select-variants-input';
import { skippedVariantsBlocker } from './skipped-variants-blocker';

/**
 * Товарные строки сделки из состояния приложения. Кэшируется: слепки вариантов
 * разбираются JSON.parse, на каждое действие стора это дорого. Пересчёт идёт
 * только при смене входа (selectModeVariantsInput) или режима сборки.
 */
export const selectDealProductRows = createSelector(
    [selectModeVariantsInput, (state: RootState) => selectComplectMode(state)],
    (input, mode): DealProductRowsResult => buildDealProductRows({ ...input, mode }),
);

/** Варианты не загрузились, а продаются вместе или их режим неизвестен: в сделку ушли бы товары одной сборки. */
export const DEAL_VARIANTS_FAILED_BLOCKER = `Варианты комплекта не загрузились, без них в сделку могут попасть не все товары: ${VARIANTS_RELOAD_HINT}`;

export const DEAL_VARIANTS_LOADING_BLOCKER =
    'Варианты ещё загружаются: повторите сохранение через несколько секунд';

/**
 * Почему сделку сейчас нельзя записать: подпись к ошибке отправки; null — можно.
 * Пока неизвестно, какие варианты продаются (список или режим сделки грузятся
 * либо не загрузились), товары не пишутся. Отклонённый вариант на экране в сделку
 * не идёт, а участник, которого собрать нельзя, блокирует запись тем же текстом,
 * что в документах.
 */
export const dealProductRowsBlocker = (state: RootState): string | null => {
    if (selectIsSaleUnknown(state)) return DEAL_VARIANTS_FAILED_BLOCKER;
    if (selectIsSaleLoading(state)) return DEAL_VARIANTS_LOADING_BLOCKER;
    const rejected = rejectedSaleBlocker(state);
    if (rejected) return rejected;
    if (selectComplectMode(state) === COMPLECT_MODE.compare) return null;
    return skippedVariantsBlocker(selectDealProductRows(state).skipped);
};
