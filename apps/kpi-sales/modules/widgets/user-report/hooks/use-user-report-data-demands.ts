'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectPlansByDayFor, usePlansData } from '@/modules/feature/plans';
// Прямой путь (не барель фичи): нужен один хук.
import { useReportDataDemand } from '@/modules/feature/report-flow/hooks/use-report-data-demand';
import {
    userReportNeedsCallings,
    userReportPlanSources,
} from '../lib/user-report-demands.util';

/**
 * Командные данные отчёта для страницы сотрудника — заявляются один раз,
 * здесь. На страницу можно прийти с вкладки, где события и звонки не
 * грузились («Дайджест», «AI аналитика», «Финансы»):
 * - события — всегда: их читают конверсии менеджера и плановые показатели
 *   событий (заглавный показатель заявляет их сам, useUserReportStats);
 * - звонки — только когда они реально нужны (userReportNeedsCallings):
 *   сотруднику задан звонковый план или в merged-цепочке конверсий есть
 *   звонковые показатели. Иначе лишний тяжёлый расчёт по всей команде.
 *
 * Звонковый план — там же, откуда его берут плитки «Планов»: при планах по
 * дням — готовые планы периода отчёта (цели из полей тогда не грузятся),
 * иначе — цели сотрудника (userReportPlanSources).
 */
export const useUserReportDataDemands = (userId: number): void => {
    const mergedCodes = useAppSelector(
        state => state.conversions.widget.merged.codes,
    );
    const from = useAppSelector(state => state.report.date.from);
    const to = useAppSelector(state => state.report.date.to);
    const targets = useAppSelector(state => state.plans.targetsByUser[userId]);
    // Планы по дням: готовые планы периода (выключены — undefined)
    const plansByDay = useAppSelector(state =>
        selectPlansByDayFor(state, from, to),
    );
    const plans = usePlansData();
    const planSources = useMemo(
        () =>
            userReportPlanSources({
                userId,
                indicators: plans.indicators,
                targets,
                plansByDay,
            }),
        [userId, plans.indicators, targets, plansByDay],
    );

    useReportDataDemand('report');
    useReportDataDemand(
        'calling',
        userReportNeedsCallings({
            plansVisible: plans.canView && plans.isConfigured,
            planSources,
            mergedCodes,
        }),
    );
};
