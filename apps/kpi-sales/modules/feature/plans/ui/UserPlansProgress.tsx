'use client';

import React from 'react';
import { CardContent } from '@workspace/ui/components/card';
import { GlassCard } from '@workspace/april-ui';
import { Target } from 'lucide-react';
import { useUserPlanTiles } from '../hooks/use-user-plan-tiles';
import { PlanProgressCell } from './PlanProgressCell';

interface UserPlansProgressProps {
    userId: number;
}

/**
 * Плитки достижения планов на странице сотрудника (user-report):
 * по включённому показателю — «факт / план · %» + жидкий прогресс с
 * риской ожидаемого темпа. Планы не настроены/фича выключена — ничего.
 * Какие плитки рисовать — useUserPlanTiles: при планах по дням только с
 * планом больше нуля (план 0 — период полного отсутствия, «плана нет»),
 * без них — с заданным планом, как на проде.
 *
 * Факты берутся из командных событий и звонков (заявляет их страница
 * сотрудника — useUserReportDataDemands). Пока данных нет — «—» со
 * скелетоном, не загрузились — «—» без анимации, но не 0.
 */
export const UserPlansProgress: React.FC<UserPlansProgressProps> = ({
    userId,
}) => {
    const { tiles, expected } = useUserPlanTiles(userId);
    if (!tiles.length) return null;

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tiles.map(({ indicator, cell }) => (
                <GlassCard
                    key={indicator.code}
                    intensity="strong"
                    className="bg-popover"
                >
                    <CardContent className="p-3">
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Target className="h-3.5 w-3.5" />
                            {indicator.displayName}
                        </p>
                        <div className="mt-2">
                            <PlanProgressCell
                                cell={cell}
                                unit={indicator.unit}
                                expected={expected}
                            />
                        </div>
                    </CardContent>
                </GlassCard>
            ))}
        </div>
    );
};
