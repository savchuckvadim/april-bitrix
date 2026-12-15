'use client';

import { useMemo } from 'react';
import { usePlanEmployees } from '../../hooks/use-plan-employees';
import type { EnabledPlanIndicator } from '../../lib/plan-achievement.util';
import { PlanCalendarCard } from './PlanCalendarCard';
import { PlanNormsCard } from './PlanNormsCard';
import { PlansByDayHints } from './PlansByDayHints';

interface PlansByDayPanelProps {
    /** Включённые показатели с названиями портала. */
    indicators: readonly EnabledPlanIndicator[];
}

/**
 * Раздел «Планы» при планах по дням: как считается план, нормы с историей
 * и календарь месяца с отметками дней и правками.
 */
export const PlansByDayPanel = ({ indicators }: PlansByDayPanelProps) => {
    const employees = usePlanEmployees();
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
            <PlanNormsCard indicators={named} employees={employees} />
            <PlanCalendarCard indicators={named} employees={employees} />
        </div>
    );
};
