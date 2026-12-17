'use client';

import { Button } from '@workspace/ui/components/button';
import { PLAN_NORMS_NOW_TEXT } from '../../lib/plan-norms-now.texts';
import { formatPlanDay, normValueText } from '../../lib/plan-norms-view.util';
import type { PlanNorm } from '../../model/plans-by-day.types';

const T = PLAN_NORMS_NOW_TEXT;

interface PlanNormFutureLineProps {
    norm: PlanNorm;
    /** Кому: «для всех» или имя сотрудника. */
    who: string;
    /** Можно удалить (норма «для всех» — не каждому). */
    canDelete: boolean;
    busy: boolean;
    onDelete: (id: string) => void;
}

/** Будущая версия короткой строкой: «С 01.01.2027 будет 3 в день — для всех». */
export const PlanNormFutureLine = ({
    norm,
    who,
    canDelete,
    busy,
    onDelete,
}: PlanNormFutureLineProps) => (
    <li className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>
            {T.future(formatPlanDay(norm.validFrom), normValueText(norm), who)}
        </span>
        {canDelete && (
            <Button
                variant="outline"
                size="sm"
                className="h-6 px-2 text-xs"
                disabled={busy}
                title={T.deleteFutureHint}
                onClick={() => onDelete(norm.id)}
            >
                {T.deleteFuture}
            </Button>
        )}
    </li>
);
