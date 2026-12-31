import type { RootState } from '@/modules/app/model/store';
import {
    buildOfRecord,
    isSameBuild,
    resolveVariantTitle,
    type ComplectVariantRecordDto,
    type VariantConfirm,
} from '@/modules/entities/complect-variant';

/**
 * Что спросить перед открытием варианта в следующем периоде отдела сервиса (null —
 * ничего). Сборка без варианта лежит только в слепке периода: набор варианта займёт
 * её место, и вернуть её будет неоткуда. В текущем периоде спрашивает
 * useCurrentPeriodGuard. Разбор записи дорогой: селектор зовут в момент нажатия.
 */
export const selectOpenVariantConfirm = (state: RootState, record: ComplectVariantRecordDto): VariantConfirm | null => {
    const { nextPeriod, openVariantSmartId, items } = state.complectVariant;
    const { general, alternative, context } = state.rowSet;
    if (!nextPeriod || openVariantSmartId !== null || !general.rows.length) return null;
    const build = buildOfRecord(record);
    if (build && isSameBuild(build, { regionCode: context.regionCode, general, alternative })) return null;
    return {
        title: `Открыть вариант «${resolveVariantTitle(items, record.variantSmartId ?? record.id)}»?`,
        description:
            'Сборка следующего периода не сохранена ни в одном варианте: её место займёт набор этого варианта. Чтобы она осталась, сначала нажмите «Сохранить сборку как вариант».',
        confirmLabel: 'Открыть вариант',
    };
};
