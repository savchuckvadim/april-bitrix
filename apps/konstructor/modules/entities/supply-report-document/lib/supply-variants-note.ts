import type { RootState } from '@/modules/app/model/store';
import {
    resolveVariantTitle,
    selectComplectMode,
    selectIsVariantAwaited,
    selectModeVariantParticipants,
    selectVariantStagesLoading,
} from '../../complect-variant';
import { COMPLECT_MODE, COMPLECT_MODE_TITLE } from '../../complect-variant/model/dto';
import { selectContractUnits } from '../../contract-document/lib/select-contract-units';

/** Варианты не загрузились, и продаются ли они вместе, неизвестно: отчёт идёт по открытой сборке. */
export const REPORT_VARIANTS_UNKNOWN_NOTE =
    'Варианты комплекта не загрузились: в отчёт и заявку пойдёт открытая сборка. ' +
    'Если вариантов в сделке несколько, обновите страницу.';

/** Продаётся открытый вариант, но списка нет: поставка с ним не связана. */
export const REPORT_VARIANT_LINK_NOTE =
    'Варианты комплекта не загрузились: поставка уйдёт без ссылки на открытый вариант, и его стадия не изменится. ' +
    'Чтобы связать их, обновите страницу.';

/** Новый вариант завести не удалось, а продаются все: отчёт вышел бы без сборки на экране. */
export const REPORT_NEW_VARIANT_BLOCKER =
    'Новый вариант не создан в Битриксе, и отчёт на все варианты вышел бы без него. Сформируйте отчёт ещё раз.';

/** Список вариантов не загрузился, а отчёт собрать можно: чего в нём или в заявке не будет. */
const failedListNote = ({ complectVariant, supplyReport }: RootState): string | null => {
    const { composition } = complectVariant;
    if (composition === null) return REPORT_VARIANTS_UNKNOWN_NOTE;
    return supplyReport.needProcess && composition.openVariantSmartId !== null ? REPORT_VARIANT_LINK_NOTE : null;
};

/**
 * Продаются все варианты, а сборка на экране стоит отдельно от них: её вариант
 * закрыт или его у неё нет. Вместе проданные варианты печатаются без неё, а
 * единственный другой уступает ей, как в договоре.
 */
const outsideSaleNote = (state: RootState): string | null => {
    const { units } = selectContractUnits(state);
    if (units.some(({ isOpen }) => isOpen)) return null;
    if (units.length) {
        const titles = units.map(({ title }) => `«${title}»`).join(', ');
        return (
            `В отчёт идут варианты: ${titles}. Сборка на экране к ним не относится и в отчёт не попадёт. ` +
            `Чтобы сделать отчёт по ней, выберите «${COMPLECT_MODE_TITLE[COMPLECT_MODE.compare]}».`
        );
    }
    const { items, openVariantSmartId } = state.complectVariant;
    const other = selectModeVariantParticipants(state).find(
        ({ variantSmartId }) => variantSmartId !== openVariantSmartId,
    );
    if (!other?.variantSmartId) return null;
    const title = resolveVariantTitle(items, other.variantSmartId);
    return `Отчёт пойдёт по сборке на экране. Вариант «${title}» в него не попадёт: если продаётся он, откройте его.`;
};

/**
 * Предупреждение к доступной кнопке отчёта: что из вариантов сделки в отчёт или
 * заявку не войдёт. Сборка, которой вариант заведёт само нажатие, войдёт.
 */
export const selectReportVariantsNote = (state: RootState): string | null => {
    const { status } = state.complectVariant;
    if (status === 'error') return failedListNote(state);
    if (status === 'loading' || selectVariantStagesLoading(state) || selectIsVariantAwaited(state)) return null;
    return outsideSaleNote(state);
};

/** Нажатие уже завело бы новой сборке вариант: его нет — отчёт на все варианты неполный. */
export const newVariantBlocker = (state: RootState): string | null =>
    selectComplectMode(state) !== COMPLECT_MODE.compare &&
    selectModeVariantParticipants(state).length > 0 &&
    selectIsVariantAwaited(state)
        ? REPORT_NEW_VARIANT_BLOCKER
        : null;
