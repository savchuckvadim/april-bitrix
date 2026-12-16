'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    analyzeUserConversions,
    useConversionDataset,
    useConversionSourcesStatus,
    useConversionsComputation,
    UserConversionInsight,
} from '@/modules/feature/report-conversions';
import { pickUserConversionDataset } from '../lib/user-conversion-dataset.util';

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
    const mergedStatus = useConversionSourcesStatus('merged', config.codes);
    const dataset = pickUserConversionDataset(
        mergedStatus,
        mergedDataset,
        kpiDataset,
    );

    const { result } = useConversionsComputation(
        dataset,
        config.codes,
        config.method,
    );

    const insight = analyzeUserConversions(result, userId);
    return insight && insight.steps.length ? insight : null;
};
