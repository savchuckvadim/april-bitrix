import type { RootState } from '@/modules/app/model/store';
import { selectModeVariantParticipants } from '@/modules/entities/complect-variant';

export const DEAL_VARIANTS_LATE_BLOCKER =
    'Варианты комплекта загрузились только сейчас, и сборка на экране ни к одному из них не относится: ' +
    'нажмите «К сделке» и выберите вариант';

/**
 * Список вариантов пришёл, когда сделку уже сохраняли, и продаются они вместе без
 * сборки на экране: её правки в товары не попали бы, а менеджер вариантов ещё не
 * видел. Начатый новый вариант сюда не относится: его заведёт само сохранение.
 */
export const lateVariantsBlocker = (state: RootState): string | null => {
    const { openVariantSmartId, isNewVariantPending } = state.complectVariant;
    const sold = selectModeVariantParticipants(state);
    if (sold.length < 2 || isNewVariantPending) return null;
    return sold.some(({ variantSmartId }) => variantSmartId === openVariantSmartId) ? null : DEAL_VARIANTS_LATE_BLOCKER;
};
