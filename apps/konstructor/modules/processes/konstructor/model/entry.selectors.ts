import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app';
import {
    buildOfRecord,
    isSameBuild,
    pickEntryCandidate,
    selectVariantRecords,
} from '@/modules/entities/complect-variant';
import { getComplectVariantPbxSmartEntityId } from '@/modules/entities/portal';
import { selectHasServicePeriods } from '@/modules/entities/service-offer';
import {
    resolveEntryTarget,
    type EntryInput,
    type EntryTarget,
} from '../lib/entry-route.util';

/** Статусы загрузки разных слайсов → единый язык решения на входе. */
const LOAD_STATUS: Record<string, EntryInput['catalog']> = {
    idle: 'idle',
    pending: 'loading',
    loading: 'loading',
    succeeded: 'done',
    ready: 'done',
    failed: 'failed',
    error: 'failed',
};

/**
 * Вариант, который открывается на входе без выбора. Слепок сделки уже
 * разложен по состоянию, и если кандидат (подсказка «открывали в прошлый раз»
 * либо единственный вариант) совпал с живой сборкой, остаётся поставить
 * указатель. Вариант, уже открытый в этой сессии («К сделке»), подходит сразу.
 * Разбирается запись одного кандидата, отпечаток живой сборки считается один
 * раз. Стадии из Битрикса не нужны: закрытый вариант снимется позже. Запросов
 * не делает; пересчёт только при смене записей или сборки.
 */
export const selectEntryAutoOpenVariantId = createSelector(
    [
        (state: RootState) => selectVariantRecords(state),
        (state: RootState) => state.complectVariant.lastOpenVariantSmartId,
        (state: RootState) => state.complectVariant.openVariantSmartId,
        (state: RootState) => state.snapshot.status,
        (state: RootState) => state.rowSet.general,
        (state: RootState) => state.rowSet.alternative,
        (state: RootState) => state.rowSet.context.regionCode,
    ],
    (
        records,
        lastOpenVariantSmartId,
        openVariantSmartId,
        snapshotStatus,
        general,
        alternative,
        regionCode,
    ): number | null => {
        if (snapshotStatus !== 'restored' || !records.length) return null;
        if (records.some(record => record.variantSmartId === openVariantSmartId)) {
            return openVariantSmartId;
        }
        const candidateId = pickEntryCandidate(
            records.map(record => record.variantSmartId),
            lastOpenVariantSmartId,
        );
        const record = records.find(item => item.variantSmartId === candidateId);
        const build = record ? buildOfRecord(record) : null;
        if (candidateId === null || !build) return null;
        return isSameBuild(build, { regionCode, general, alternative })
            ? candidateId
            : null;
    },
);

/** Строка-исход, а не объект: селектор стабилен и не дёргает перерисовки. */
export const selectEntryTarget = (state: RootState): EntryTarget =>
    resolveEntryTarget({
        dealId: state.app.dealId,
        catalog: LOAD_STATUS[state.catalog.loading] ?? 'idle',
        snapshot: state.snapshot.status,
        portal: LOAD_STATUS[state.portal.status] ?? 'idle',
        hasVariantSmart: Boolean(
            getComplectVariantPbxSmartEntityId(state.portal.current),
        ),
        variants: LOAD_STATUS[state.complectVariant.status] ?? 'idle',
        variantsCount: selectVariantRecords(state).length,
        autoOpenVariantSmartId: selectEntryAutoOpenVariantId(state),
        providers: LOAD_STATUS[state.documentProvider.status] ?? 'idle',
        periods: selectHasServicePeriods(state) ? (LOAD_STATUS[state.serviceOffer.status] ?? 'idle') : 'done',
    });
