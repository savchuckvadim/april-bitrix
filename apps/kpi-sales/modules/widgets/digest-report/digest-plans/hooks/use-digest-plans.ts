'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
    useEnsureReadyPlans,
    usePlansData,
} from '@/modules/feature/plans';
import { useDigestData } from '../../lib/digest-data.context';
import {
    buildDigestPlanRows,
    expectedShareOfDay,
} from '../../lib/digest-plan-fact.util';

/**
 * План дня: включённые показатели «Планов», цели сотрудников, план CRM и
 * факты из дайджеста по всем сотрудникам выборки (как таблица — фокус не
 * сужает). Рядовой без PLANS_VIEW_ALL видит только свою строку.
 */
export const useDigestPlans = () => {
    const { indicators, isConfigured, canView, canViewAll, currentUserId } =
        usePlansData();
    const targetsByUser = useAppSelector(state => state.plans.targetsByUser);
    const { rows: allRows, date } = useDigestData();
    // Планы по дням: готовый план дня с бэка (дайджест его сам не несёт)
    const plansByDay = useAppSelector(state =>
        selectPlansByDayFor(state, date, date),
    );
    // План дня не пришёл — «загружаем» / «планы не загрузились», не «не задан»
    const planStatus = useAppSelector(state =>
        selectReadyPlansStatusFor(state, date, date),
    );
    useEnsureReadyPlans(
        allRows.map(row => row.userId),
        date,
        date,
    );

    return useMemo(() => {
        const employees = allRows
            .filter(row => canViewAll || row.userId === currentUserId)
            .map(row => row.employee);
        const rows = buildDigestPlanRows(
            employees,
            indicators,
            targetsByUser,
            date,
            plansByDay,
            planStatus,
        );
        return {
            visible: canView && isConfigured && rows.length > 0,
            indicators,
            rows,
            presentUserIds: rows.map(row => row.userId),
            expected: expectedShareOfDay(date),
        };
    }, [
        allRows,
        canViewAll,
        currentUserId,
        indicators,
        targetsByUser,
        plansByDay,
        planStatus,
        date,
        canView,
        isConfigured,
    ]);
};
