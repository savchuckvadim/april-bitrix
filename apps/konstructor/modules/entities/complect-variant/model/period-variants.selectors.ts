import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '../../catalog';
// прямым путём: баррель слепка тянет thunk'и
import { parseSnapshotV2 } from '../../snapshot/lib/v2/serialize';
import type { PeriodVariantBuild, PeriodVariants, PeriodVariantStage, SnapshotV2 } from '../../snapshot/model/types';
import { periodBuildOf } from '../lib/period-build.util';
import { withVariantEntries, withVariantEntry } from '../lib/period-variants.util';
import { canRejectVariant, canRestoreVariant } from '../lib/stage';
import {
    selectComposition,
    selectIsRunningVariant,
    selectVariantRecords,
    selectVariantStageOf,
} from './ComplectVariantSlice';

/** Наборы вариантов, какими их видит следующий период: свои, а где своего нет — действующего комплекта. */
const selectSeenBuilds = createSelector([selectVariantRecords, selectCatalog], (records, catalog): PeriodVariantBuild[] =>
    records.flatMap(({ variantSmartId, rows }) => {
        if (variantSmartId === null) return [];
        const snapshot = parseSnapshotV2(rows);
        return snapshot ? [periodBuildOf(variantSmartId, snapshot, catalog)] : [];
    }),
);

/**
 * То же про стадии вариантов действующего комплекта; из Битрикса они ещё не
 * пришли — пусто. «Успех» и «Не состоялся» ставит бэк по итогу заявки, в
 * конструкторе их не снять: период их не запоминает и видит по элементу.
 */
const selectSeenStages = createSelector(
    [
        selectVariantRecords,
        (state: RootState) => state.complectVariant.itemsStatus,
        selectIsRunningVariant,
        selectVariantStageOf,
    ],
    (records, itemsStatus, isRunning, stageOf): PeriodVariantStage[] =>
        itemsStatus === 'ready'
            ? records.flatMap(({ variantSmartId }) => {
                  if (variantSmartId === null || !isRunning(variantSmartId)) return [];
                  const stage = stageOf(variantSmartId);
                  return canRejectVariant(stage) || canRestoreVariant(stage) ? [{ variantSmartId, stage }] : [];
              })
            : [],
);

/**
 * Что следующий период отдела сервиса решил о вариантах сам: настройки сборки,
 * стадии и наборы тех, кого в нём открывали, у открытого — живая сборка `live`.
 * Открыт текущий период или вариантов у сделки нет — null.
 */
export const ownPeriodVariantsOf = (state: RootState, live: SnapshotV2): PeriodVariants | null => {
    const { nextPeriod, records, composition, openVariantSmartId } = state.complectVariant;
    if (!nextPeriod || (!records.length && !composition)) return null;
    const { builds, stages, isComplete } = nextPeriod;
    return {
        composition: { ...selectComposition(state), openVariantSmartId },
        builds:
            openVariantSmartId === null
                ? builds
                : withVariantEntry(builds, periodBuildOf(openVariantSmartId, live, selectCatalog(state))),
        stages,
        ...(isComplete ? { isComplete } : {}),
    };
};

/**
 * Варианты следующего периода для его слепка. К своему добавлены наборы и стадии
 * остальных вариантов: записанные со слепком, они дальше не зависят от правок
 * текущего периода. Список вариантов не загрузился — пишется то, что период
 * помнил о них сам.
 */
export const periodVariantsOf = (state: RootState, live: SnapshotV2): PeriodVariants | null => {
    const own = ownPeriodVariantsOf(state, live);
    if (!own) return null;
    const builds = withVariantEntries(selectSeenBuilds(state), own.builds);
    const isListed =
        state.complectVariant.status === 'ready' &&
        selectVariantRecords(state).every(
            ({ variantSmartId }) =>
                variantSmartId === null || builds.some(build => build.variantSmartId === variantSmartId),
        );
    return {
        ...own,
        builds,
        stages: withVariantEntries(selectSeenStages(state), own.stages),
        ...(isListed ? { isComplete: true } : {}),
    };
};
