'use client';

import { useMemo } from 'react';
import type { RTableAnnotation } from '@workspace/april-ui';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { RatingDataset } from '@/modules/feature/report-rating';
import { useIndicatorLabeler } from '@/modules/feature/portal-view';
// Прямой путь до селекторов, не барель фичи: барель тянет её UI.
import {
    selectCallingsSourceStatus,
    selectEventsSourceStatus,
} from '@/modules/feature/report-flow/model/report-source-status.selectors';
import type { ReportSourceStatus } from '@/modules/feature/report-flow/lib/report-source-status.util';
// Прямой путь до селектора, не барель сущности.
import { selectCountedReportRows } from '@/modules/entities/report/model/report.selectors';
import type {
    ConversionMethod,
    ConversionScope,
} from '../model/conversion.types';
import {
    buildConversionCellMap,
    buildConversionResult,
    buildMedianByCode,
    ConversionResult,
    ConversionStep,
} from '../lib/conversion-calc.util';
import { getDatasetForScope } from '../lib/conversion-dataset.util';
import {
    conversionSourcesStatus,
    EMPTY_CONVERSION_DATASET,
} from '../lib/conversion-sources.util';
import { buildConversionAnnotations } from '../lib/conversion-annotations.util';

export interface ConversionsComputation {
    dataset: RatingDataset;
    result: ConversionResult;
    cellMap: Map<string, ConversionStep>;
    medianByCode: Map<string, ConversionStep>;
}

/**
 * Готовность данных конверсий scope для цепочки codes (события, звонки или
 * оба — см. conversionSourcesStatus): ready — данные пришли по действующему
 * фильтру; pending — грузятся; failed — не загрузились.
 */
export const useConversionSourcesStatus = (
    scope: ConversionScope,
    codes: readonly string[],
): ReportSourceStatus => {
    const events = useAppSelector(selectEventsSourceStatus);
    const callings = useAppSelector(selectCallingsSourceStatus);
    return conversionSourcesStatus(scope, { events, callings }, codes);
};

/**
 * Датасет scope поверх текущих (уже отфильтрованных) данных стора.
 * merged учитывает выбор показателей объединённого отчёта (и сотрудников из снимка ссылки).
 * Названия показателей — свои названия портала (после отбора по исходным).
 *
 * Пока данные scope для цепочки codes не готовы (useConversionSourcesStatus),
 * датасет пуст: объединённая цепочка со звонковыми шагами без звонков
 * посчитала бы шаги между оставшимися показателями. Колонок событий, которые
 * ещё считаются (предварительные цифры), в датасете нет: шаг с ними от нуля
 * не считается.
 */
export const useConversionDataset = (
    scope: ConversionScope,
    codes: readonly string[],
): RatingDataset => {
    const report = useAppSelector(selectCountedReportRows);
    const callings = useAppSelector(state => state.callingStatistics.items);
    const mergedSelection = useAppSelector(state => state.mergedReport);
    const labelOf = useIndicatorLabeler();
    const isReady = useConversionSourcesStatus(scope, codes) === 'ready';

    return useMemo(
        () =>
            isReady
                ? getDatasetForScope(
                      scope,
                      report,
                      callings ?? [],
                      {
                          selectedUsers: mergedSelection.selectedUsers,
                          selectedActions: mergedSelection.selectedActions,
                      },
                      labelOf,
                  )
                : EMPTY_CONVERSION_DATASET,
        [isReady, scope, report, callings, mergedSelection, labelOf],
    );
};

/**
 * Аннотации «% конверсии» для ячеек основной таблицы scope
 * (undefined — конверсии выключены или цепочка неполная).
 */
export const useTableConversionAnnotations = (
    scope: ConversionScope,
): Map<string, RTableAnnotation> | undefined => {
    const config = useAppSelector(state => state.conversions.table[scope]);
    const dataset = useConversionDataset(scope, config.codes);

    return useMemo(() => {
        if (!config.enabled) return undefined;
        const result = buildConversionResult(
            dataset,
            config.codes,
            config.method,
        );
        if (!result.stepDefs.length) return undefined;
        return buildConversionAnnotations(result, config.method);
    }, [config, dataset]);
};

/** Полный расчёт конверсий по произвольной цепочке поверх датасета. */
export const useConversionsComputation = (
    dataset: RatingDataset,
    codes: string[],
    method: ConversionMethod,
): ConversionsComputation =>
    useMemo(() => {
        const result = buildConversionResult(dataset, codes, method);
        return {
            dataset,
            result,
            cellMap: buildConversionCellMap(result),
            medianByCode: buildMedianByCode(result),
        };
    }, [dataset, codes, method]);
