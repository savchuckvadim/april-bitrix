'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { usePlanEmployees } from '../../hooks/use-plan-employees';
import type { EnabledPlanIndicator } from '../../lib/plan-achievement.util';
import { selectCanSetCommonPlanNorm } from '../../model/plans.selectors';
import { PlanCalendarCard } from './PlanCalendarCard';
import { PlanMirrorCard } from './PlanMirrorCard';
import { PlanNormsCard } from './PlanNormsCard';
import { PlansByDayHints } from './PlansByDayHints';

interface PlansByDayPanelProps {
    /** Включённые показатели с названиями портала. */
    indicators: readonly EnabledPlanIndicator[];
}

/**
 * Раздел «Планы» при планах по дням: как считается план, нормы с историей,
 * календарь месяца с отметками дней и правками и запись планов в поля
 * сотрудников по кнопке. Норму «для всех» предлагаем только тому, чей
 * периметр — все сотрудники продаж (как проверяет сервер).
 */
export const PlansByDayPanel = ({ indicators }: PlansByDayPanelProps) => {
    const employees = usePlanEmployees();
    const allowCommon = useAppSelector(selectCanSetCommonPlanNorm);
    const named = useMemo(
        () =>
            indicators.map(item => ({
                code: item.code,
                name: item.displayName,
            })),
        [indicators],
    );
    return (
        <div className="space-y-4">
            <PlansByDayHints />
            <PlanNormsCard
                indicators={named}
                employees={employees}
                allowCommon={allowCommon}
            />
            <PlanCalendarCard indicators={named} employees={employees} />
            <PlanMirrorCard />
        </div>
    );
};
