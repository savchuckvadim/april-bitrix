'use client';

import React from 'react';
import { MicroSkeleton } from '@workspace/april-ui';
import type { PlanUnit } from '../model';
import type { ReadyPlansStatus } from '../model/plans-by-day.types';
import { formatPlanValue } from '../lib/plans.data';
import { READY_PLANS_GAP_TEXT } from '../lib/plans-by-day.texts';

interface PlanProgressNoPlanProps {
    /** Факт; null — источник ещё не готов («—»). */
    fact: number | null;
    unit: PlanUnit;
    /** Почему плана нет: готовые планы дозапрашиваются или не загрузились. */
    gap: ReadyPlansStatus;
}

/**
 * Ячейка, план которой неизвестен (планы по дням): «факт / — · —».
 * Дозапрос идёт — скелетон вместо полосы; упал — без анимации, короткое
 * «планы не загрузились» и подсказка, что сделать (как SourceStatusNote у
 * хвостов отчёта), а не «план не задан».
 */
export const PlanProgressNoPlan: React.FC<PlanProgressNoPlanProps> = ({
    fact,
    unit,
    gap,
}) => (
    <div
        className="min-w-[140px] space-y-1"
        title={READY_PLANS_GAP_TEXT[gap].hint}
    >
        <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium">
                {formatPlanValue(fact, unit)}
                <span className="text-muted-foreground"> / —</span>
            </span>
            <span className="font-semibold text-muted-foreground">—</span>
        </div>
        {gap === 'loading' ? (
            <MicroSkeleton className="h-2 rounded-full" />
        ) : (
            <p className="text-[0.6875rem] leading-snug text-muted-foreground">
                {READY_PLANS_GAP_TEXT.failed.label}
            </p>
        )}
    </div>
);
