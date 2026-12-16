'use client';

import React from 'react';
import { MicroSkeleton } from '@workspace/april-ui';
import type { PlanUnit } from '../model';
import type { PlanFactGap } from '../lib/plan-fact.util';
import { formatPlanValue, PLAN_FACT_GAP_HINT } from '../lib/plans.data';

interface PlanProgressNoFactProps {
    /** План на выбранный период. */
    plan: number;
    unit: PlanUnit;
    /** Почему факта нет: грузится или не загрузился. */
    gap: PlanFactGap;
}

/**
 * Ячейка плана, факт которого неизвестен: «— / план · —». Данные грузятся —
 * скелетон вместо полосы; не загрузились — пустая полоса без анимации и
 * подсказка про «Повторить» (скелетон обещал бы, что вот-вот загрузится).
 * Ноль и пустая полоса читались бы как «0 % плана».
 */
export const PlanProgressNoFact: React.FC<PlanProgressNoFactProps> = ({
    plan,
    unit,
    gap,
}) => (
    <div className="min-w-[140px] space-y-1" title={PLAN_FACT_GAP_HINT[gap]}>
        <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium text-muted-foreground">
                —
                <span>
                    {' '}
                    / {formatPlanValue(plan, unit)}
                </span>
            </span>
            <span className="font-semibold text-muted-foreground">—</span>
        </div>
        {gap === 'pending' ? (
            <MicroSkeleton className="h-2 rounded-full" />
        ) : (
            <span aria-hidden className="block h-2 rounded-full bg-muted" />
        )}
    </div>
);
