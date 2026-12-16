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
// Прямой путь (не барель фичи): нужен один хук.
import { useReportDataDemand } from '@/modules/feature/report-flow/hooks/use-report-data-demand';

/**
 * Инсайт конверсий менеджера на фоне команды (цепочка merged-блока;
 * фолбэк на kpi-датасет). null — данных нет (секция не рендерится).
 * Пока события или звонки грузятся — тоже null: фолбэк на одни события
 * показал бы другую цепочку, а через секунды её сменила бы настоящая.
 * Цепочка merged читает события и звонки — они заявлены: на страницу
 * сотрудника можно прийти с вкладки, где их не грузили («Дайджест»).
 */
export const useUserConversions = (
    userId: number,
): UserConversionInsight | null => {
    const config = useAppSelector(state => state.conversions.widget.merged);
    useReportDataDemand('report');
    useReportDataDemand('calling');

    const mergedDataset = useConversionDataset('merged');
    const kpiDataset = useConversionDataset('kpi');
    const isMergedPending = useConversionSourcesStatus('merged') === 'pending';
    const dataset = isMergedPending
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
