import type { RootState } from '@/modules/app/model/store';
import { selectComplectMode, selectVariantStagesLoading } from './ComplectVariantSlice';
import { COMPLECT_MODE } from './dto';

/**
 * Известно ли, что продаётся. Документы и товары сделки берут участников по режиму
 * сделки, а он и список вариантов приходят с сервера и могут не прийти.
 */

type VariantsState = Pick<RootState, 'complectVariant'>;

/**
 * Режим сделки неизвестен: её настройки ещё ни разу не прочитаны. Список не
 * запрашивали (на портале нет смарта вариантов) — сделка обычная.
 */
export const selectIsSaleModeUnknown = ({ complectVariant }: VariantsState): boolean =>
    complectVariant.status !== 'idle' && complectVariant.composition === null && !complectVariant.isCompositionRead;

/** Варианты продаются вместе, или это ещё неизвестно: одной сборки на экране для ответа мало. */
const needsVariantList = (state: VariantsState): boolean =>
    selectIsSaleModeUnknown(state) || selectComplectMode(state) !== COMPLECT_MODE.compare;

/** Что продаётся, неизвестно: варианты не загрузились. По одной сборке товары и отчёт могли бы выйти неполными. */
export const selectIsSaleUnknown = (state: VariantsState): boolean =>
    state.complectVariant.status === 'error' && needsVariantList(state);

/** Что продаётся, станет видно, когда варианты и их стадии загрузятся. */
export const selectIsSaleLoading = (state: VariantsState): boolean =>
    needsVariantList(state) && (state.complectVariant.status === 'loading' || selectVariantStagesLoading(state));
