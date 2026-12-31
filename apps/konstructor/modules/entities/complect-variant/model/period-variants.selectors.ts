import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { selectCatalog, type Catalog } from '../../catalog';
// прямым путём: баррель слепка тянет thunk'и
import { parseSnapshotV2 } from '../../snapshot/lib/v2/serialize';
import type { PeriodVariantBuild, PeriodVariants, PeriodVariantStage, SnapshotV2 } from '../../snapshot/model/types';
import { periodBuildOf } from '../lib/period-build.util';
import { withVariantEntries, withVariantEntry } from '../lib/period-variants.util';
import { canRejectVariant, canRestoreVariant } from '../lib/stage';
import type { ComplectVariantRecordDto } from './dto';
import {
    selectComposition,
    selectIsRunningVariant,
    selectVariantRecords,
    selectVariantStageOf,
} from './ComplectVariantSlice';

/**
 * Набор варианта из его записи. Запись старого формата или с неполной строкой
 * набора не даёт: из-за неё одной сохранение всего периода срываться не должно.
 */
const seenBuildOf = (
    { variantSmartId, rows }: ComplectVariantRecordDto,
    catalog: Catalog,
): PeriodVariantBuild | null => {
    const snapshot = variantSmartId === null ? null : parseSnapshotV2(rows);
    if (variantSmartId === null || !snapshot) return null;
    try {
        return periodBuildOf(variantSmartId, snapshot, catalog);
    } catch {
        return null;
    }
};

/** Наборы вариантов, какими их видит следующий период: свои, а где своего нет — действующего комплекта. */
const selectSeenBuilds = createSelector([selectVariantRecords, selectCatalog], (records, catalog): PeriodVariantBuild[] =>
    records.map(record => seenBuildOf(record, catalog)).filter(build => build !== null),
);

/**
 * То же про стадии вариантов действующего комплекта; из Битрикса они ещё не
 * пришли — пусто. Элемента варианта в списке нет (удалён в Битриксе, нет прав) —
 * стадия неизвестна: «в работе» в слепке снимает прежний отказ, и записывать её
 * наугад нельзя. «Успех» и «Не состоялся» ставит бэк по итогу заявки, в
 * конструкторе их не снять: такую стадию период не запоминает. Пока своей записи
 * о варианте у него нет, он видит её по элементу (selectVariantStageOf).
 */
const selectSeenStages = createSelector(
    [
        selectVariantRecords,
        (state: RootState) => state.complectVariant.items,
        (state: RootState) => state.complectVariant.itemsStatus,
        selectIsRunningVariant,
        selectVariantStageOf,
    ],
    (records, items, itemsStatus, isRunning, stageOf): PeriodVariantStage[] =>
        itemsStatus === 'ready'
            ? records.flatMap(({ variantSmartId }) => {
                  if (variantSmartId === null || !isRunning(variantSmartId)) return [];
                  if (!items.some(item => item.id === variantSmartId)) return [];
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
