import type { RootState } from '@/modules/app/model/store';
import {
    buildOfRecord,
    isSameBuild,
    resolveVariantTitle,
    selectVariantRecords,
    type ComplectVariantRecordDto,
    type VariantConfirm,
} from '@/modules/entities/complect-variant';

/**
 * Что спросить перед открытием варианта в следующем периоде отдела сервиса (null —
 * ничего). Сборка без варианта лежит только в слепке периода: набор варианта займёт
 * её место, и вернуть её будет неоткуда. Та же сборка есть у одного из вариантов
 * (его только что закрыли) — терять нечего. В текущем периоде спрашивает
 * useCurrentPeriodGuard. Разбор записей дорогой: селектор зовут в момент нажатия.
 */
export const selectOpenVariantConfirm = (state: RootState, record: ComplectVariantRecordDto): VariantConfirm | null => {
    const { nextPeriod, openVariantSmartId, items } = state.complectVariant;
    const { general, alternative, context } = state.rowSet;
    if (!nextPeriod || openVariantSmartId !== null || !general.rows.length) return null;
    const live = { regionCode: context.regionCode, general, alternative };
    const isKept = selectVariantRecords(state).some(candidate => {
        const build = buildOfRecord(candidate);
        return build !== null && isSameBuild(build, live);
    });
    if (isKept) return null;
    return {
        title: `Открыть вариант «${resolveVariantTitle(items, record.variantSmartId ?? record.id)}»?`,
        description:
            'Сборка следующего периода не сохранена ни в одном варианте: её место займёт набор этого варианта. Чтобы она осталась, сначала нажмите «Сохранить сборку как вариант».',
        confirmLabel: 'Открыть вариант',
    };
};
