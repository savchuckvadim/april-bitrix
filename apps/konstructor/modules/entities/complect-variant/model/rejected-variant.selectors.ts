import type { RootState } from '@/modules/app/model/store';
import { COMPLECT_VARIANT_STAGE } from '../lib/stage';
import { resolveVariantTitle } from '../lib/variant-title.util';
import { selectModeVariantParticipants, selectVariantStageOf } from './ComplectVariantSlice';

/**
 * Отклонённый вариант не продаётся (решение владельца 01.01.2027): открыть и
 * посмотреть его можно, а документы и товары сделки по нему закрыты, пока его не
 * вернут в работу. «Успех» и «Не состоялся» сюда не относятся: их ставит бэк при
 * переносе в сервисную сделку, и кнопки «Вернуть» у них нет.
 */

type VariantsState = Pick<RootState, 'complectVariant'>;

const RESTORE_HINT = 'верните его в работу: «Варианты», кнопка «Вернуть»';

/** Открытый вариант, если он отклонён. */
const rejectedOpenVariantId = (state: VariantsState): number | null => {
    const { openVariantSmartId } = state.complectVariant;
    if (openVariantSmartId === null) return null;
    return selectVariantStageOf(state)(openVariantSmartId) === COMPLECT_VARIANT_STAGE.rejected
        ? openVariantSmartId
        : null;
};

/** КП, «3 КП» и счёт идут по открытому варианту: почему с отклонённым их не сделать; null — можно. */
export const rejectedVariantBlocker = (state: VariantsState): string | null => {
    const rejectedId = rejectedOpenVariantId(state);
    if (rejectedId === null) return null;
    return `Вариант «${resolveVariantTitle(state.complectVariant.items, rejectedId)}» отклонён. Чтобы работать с ним, ${RESTORE_HINT}`;
};

/**
 * Договор, отчёт о поставке и товары сделки идут по режиму сделки. Два и больше
 * незакрытых варианта продаются без отклонённого, и он им не мешает. Меньше —
 * документ взял бы сборку с экрана, то есть отклонённый вариант.
 */
export const rejectedSaleBlocker = (state: VariantsState): string | null => {
    const rejectedId = rejectedOpenVariantId(state);
    if (rejectedId === null) return null;
    const sold = selectModeVariantParticipants(state);
    if (sold.length > 1) return null;
    const otherId = sold[0]?.variantSmartId;
    if (!otherId) return rejectedVariantBlocker(state);
    const { items } = state.complectVariant;
    return (
        `Вариант «${resolveVariantTitle(items, rejectedId)}» отклонён. ` +
        `Откройте вариант «${resolveVariantTitle(items, otherId)}» или ${RESTORE_HINT}`
    );
};
