'use client';

import React from 'react';
import { MicroSkeleton } from '@workspace/april-ui';
import type { PlanUnit } from '../model';
import { formatPlanValue, PLAN_FACT_PENDING_HINT } from '../lib/plans.data';

interface PlanProgressPendingProps {
    /** План на выбранный период. */
    plan: number;
    unit: PlanUnit;
}

/**
 * Ячейка плана, факт которого ещё неизвестен (данные источника не пришли):
 * «— / план · —» и скелетон вместо полосы. Ноль и пустая полоса читались
 * бы как «0 % плана».
 */
export const PlanProgressPending: React.FC<PlanProgressPendingProps> = ({
    plan,
    unit,
}) => (
    <div className="min-w-[140px] space-y-1" title={PLAN_FACT_PENDING_HINT}>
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
        <MicroSkeleton className="h-2 rounded-full" />
    </div>
);
