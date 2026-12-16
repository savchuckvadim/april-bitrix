'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectIsPublic } from '@/modules/app';
import {
    hasReadyUserPlans,
    isUserPlanSet,
} from '../lib/user-plan-tiles.util';
import {
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
} from '../model/plans.selectors';
import { useEnsureReadyPlans } from './use-ensure-ready-plans';
import { usePlansData } from './use-plans-data';

/**
 * Есть ли у сотрудника хоть один заданный план (для гейта секции
 * user-report: пустой заголовок «Планы» не показываем). При планах по дням
 * — по готовым планам периода отчёта (дозапрашиваются сами), иначе — по
 * целям из полей пользователя. План ≤ 0 — «плана нет» (isUserPlanSet), как
 * у плиток «Планов». Готовые планы не загрузились — секция есть: её
 * плитки скажут «планы не загрузились», а не пропадут молча
 * (hasReadyUserPlans); на повторе дозапроса секция не мигает.
 */
export const useHasUserPlans = (userId: number): boolean => {
    const isPublic = useAppSelector(selectIsPublic);
    const plans = usePlansData();
    const from = useAppSelector(state => state.report.date.from);
    const to = useAppSelector(state => state.report.date.to);
    const targets = useAppSelector(
        state => state.plans.targetsByUser[userId],
    );
    const plansByDay = useAppSelector(state =>
        selectPlansByDayFor(state, from, to),
    );
    const planStatus = useAppSelector(state =>
        selectReadyPlansStatusFor(state, from, to),
    );
    useEnsureReadyPlans([userId], from, to);

    return useMemo(() => {
        if (isPublic || !plans.canView || !plans.isConfigured) return false;
        if (plansByDay) {
            return hasReadyUserPlans(
                plansByDay,
                planStatus,
                userId,
                plans.indicators.map(indicator => indicator.code),
            );
        }
        if (!targets) return false;
        return plans.indicators.some(indicator =>
            isUserPlanSet(targets[indicator.code]),
        );
    }, [
        isPublic,
        plans.canView,
        plans.isConfigured,
        plans.indicators,
        targets,
        plansByDay,
        planStatus,
        userId,
    ]);
};
