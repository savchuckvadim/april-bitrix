'use client';

import { Button } from '@workspace/ui/components/button';
import type { PlanCommonNormSuggestion } from '../../lib/plan-common-norm-suggest.util';
import { PLAN_NORMS_NOW_TEXT } from '../../lib/plan-norms-now.texts';
import { normValueText } from '../../lib/plan-norms-view.util';

const T = PLAN_NORMS_NOW_TEXT;

interface PlanNormSameForAllHintProps {
    suggestion: PlanCommonNormSuggestion;
    busy: boolean;
    /** Открыть «Одну норму для всех» с этим значением и сроком. */
    onApply: (suggestion: PlanCommonNormSuggestion) => void;
}

/**
 * Над списком показателя: «У всех 5 сотрудников 30 в месяц — сделать
 * одной нормой для всех?» и кнопка, открывающая «Одну норму для всех» с
 * этим значением и сроком (с 1-го числа текущего месяца).
 */
export const PlanNormSameForAllHint = ({
    suggestion,
    busy,
    onApply,
}: PlanNormSameForAllHintProps) => (
    <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {T.sameForAll(
            suggestion.count,
            normValueText({
                value: suggestion.value,
                periodUnit: suggestion.unit,
            }),
        )}
        <Button
            variant="outline"
            size="sm"
            className="h-6 px-2 text-xs"
            disabled={busy}
            title={T.sameForAllHint}
            onClick={() => onApply(suggestion)}
        >
            {T.sameForAllAction}
        </Button>
    </p>
);
