'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { usePlansData } from '@/modules/feature/plans';
import { chainUsesCallings } from '@/modules/feature/report-conversions/lib/conversion-sources.util';
// Прямой путь (не барель фичи): нужен один хук.
import { useReportDataDemand } from '@/modules/feature/report-flow/hooks/use-report-data-demand';

/**
 * Командные данные отчёта для страницы сотрудника — заявляются один раз,
 * здесь. На страницу можно прийти с вкладки, где события и звонки не
 * грузились («Дайджест», «AI аналитика», «Финансы»):
 * - события — всегда: их читают конверсии менеджера и плановые показатели
 *   событий (заглавный показатель заявляет их сам, useUserReportStats);
 * - звонки — только когда они реально нужны: в merged-цепочке конверсий
 *   есть звонковые показатели или у портала включены звонковые плановые
 *   показатели. Иначе лишний тяжёлый расчёт статистики по всей команде.
 */
export const useUserReportDataDemands = (): void => {
    const mergedCodes = useAppSelector(
        state => state.conversions.widget.merged.codes,
    );
    const plans = usePlansData();
    const plansNeedCallings =
        plans.canView &&
        plans.isConfigured &&
        plans.indicators.some(item => item.factSource === 'calling');

    useReportDataDemand('report');
    useReportDataDemand(
        'calling',
        plansNeedCallings || chainUsesCallings(mergedCodes),
    );
};
