import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import {
    rejectedSaleBlocker,
    selectComplectMode,
    selectIsSaleLoading,
    selectVariantStagesLoading,
} from '../../complect-variant';
import { VARIANTS_RELOAD_HINT } from '../../complect-variant/lib/reload-hint';
import { COMPLECT_MODE } from '../../complect-variant/model/dto';
import { selectModeVariantsInput } from '../../offer-document/lib/select-variants-input';
import { skippedVariantsBlocker } from '../../offer-document/lib/skipped-variants-blocker';
import { contractRequestBlocker } from './build-contract-request';
import { buildContractUnits, type ContractUnitsResult } from './contract-units';

/**
 * Единицы договора из состояния приложения. Кэшируется: слепки вариантов
 * разбираются JSON.parse, на каждое действие стора это дорого. Пересчёт идёт
 * только при смене входа (selectModeVariantsInput: каталог, участники по
 * режиму сделки, открытый вариант, строки набора) или режима сборки.
 */
export const selectContractUnits = createSelector(
    [selectModeVariantsInput, (state: RootState) => selectComplectMode(state)],
    (input, mode): ContractUnitsResult => buildContractUnits({ ...input, mode }),
);

/**
 * Известно, какие варианты идут в договор, и спецификации можно запрашивать.
 * Настройки сделки ждём всегда, стадии вариантов из Битрикса — только когда
 * варианты продаются вместе: договору по открытой сборке они не нужны, и
 * медленный Битрикс его не задерживает.
 */
export const selectContractVariantsSettled = (state: RootState): boolean =>
    state.complectVariant.status !== 'loading' &&
    (selectComplectMode(state) === COMPLECT_MODE.compare || !selectVariantStagesLoading(state));

/** Продаются все варианты, а их список не загрузился: договор по одной сборке был бы неполным. */
export const VARIANTS_FAILED_BLOCKER = `Варианты комплекта не загрузились, договор на все варианты не собрать: ${VARIANTS_RELOAD_HINT}`;

/**
 * Почему договор (или договоры вариантов) сейчас не собрать — подпись к
 * заблокированной кнопке; null — можно. К блокеру живого договора добавляются
 * проверки вариантов: пока список, режим сделки или стадии грузятся, неизвестно,
 * кто участвует; продаются все, а список не загрузился — договор вышел бы
 * неполным; сборка на экране отклонена, а другой взять нельзя — договор ждёт;
 * участник, которого собрать нельзя, блокирует формирование тем же текстом, что
 * в КП. Режим прочитать не удалось — договор по открытой сборке остаётся
 * доступен с предупреждением (selectVariantsUnknownNote).
 */
export const contractGenerateBlocker = (state: RootState): string | null => {
    const base = contractRequestBlocker(state);
    if (base) return base;
    if (selectIsSaleLoading(state)) return 'Варианты ещё загружаются';
    const rejected = rejectedSaleBlocker(state);
    if (rejected) return rejected;
    if (selectComplectMode(state) === COMPLECT_MODE.compare) return null;
    if (state.complectVariant.status === 'error') return VARIANTS_FAILED_BLOCKER;
    return skippedVariantsBlocker(selectContractUnits(state).skipped);
};
