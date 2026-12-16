'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    analyzeUserConversions,
    EMPTY_CONVERSION_DATASET,
    useConversionDataset,
    useConversionSourcesStatus,
    useConversionsComputation,
    UserConversionInsight,
} from '@/modules/feature/report-conversions';

/**
 * Инсайт конверсий менеджера на фоне команды (цепочка merged-блока;
 * фолбэк на kpi-датасет, когда merged пришёл без строк). null — данных нет
 * (секция не рендерится). Пока данные merged-цепочки не готовы (грузятся
 * или не загрузились) — тоже null: фолбэк на одни события показал бы другую
 * цепочку. Источники для страницы заявляет useUserReportDataDemands.
 */
export const useUserConversions = (
    userId: number,
): UserConversionInsight | null => {
    const config = useAppSelector(state => state.conversions.widget.merged);

    const mergedDataset = useConversionDataset('merged', config.codes);
    const kpiDataset = useConversionDataset('kpi', config.codes);
    const isMergedReady =
        useConversionSourcesStatus('merged', config.codes) === 'ready';
    const dataset = !isMergedReady
        ? EMPTY_CONVERSION_DATASET
        : mergedDataset.rows.length
          ? mergedDataset
          : kpiDataset;

    const { result } = useConversionsComputation(
        dataset,
        config.codes,
        config.method,
    );

    const insight = analyzeUserConversions(result, userId);
    return insight && insight.steps.length ? insight : null;
};
