'use client';

import { normSinceShort } from '../../lib/plan-norms-now.util';
import { normValueText } from '../../lib/plan-norms-view.util';
import type { PlanNorm } from '../../model/plans-by-day.types';

interface PlanNormNowLineProps {
    /** Кому: «Все сотрудники» или имя сотрудника. */
    who: string;
    norm: PlanNorm;
}

/** Действующая норма одной строкой: «Все сотрудники — 2 в день · с 17.12.2026». */
export const PlanNormNowLine = ({ who, norm }: PlanNormNowLineProps) => (
    <li className="flex flex-wrap items-baseline gap-x-2">
        <span>{who}</span>
        <span className="font-medium">{normValueText(norm)}</span>
        <span className="text-xs text-muted-foreground">
            {normSinceShort(norm)}
        </span>
    </li>
);
