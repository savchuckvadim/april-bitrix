'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { planOverrideRequest } from '../../lib/plan-day-form.util';
import { formatPlanNumber } from '../../lib/plan-norms-view.util';
import {
    PLAN_LIMITS,
    planValueInputLength,
} from '../../lib/plans-by-day.limits';
import {
    PLANS_BY_DAY_HINTS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import type { PlanOverride } from '../../model/plans-by-day.types';

const T = PLANS_BY_DAY_TEXT.day;

const VALUE_MAX_LENGTH = planValueInputLength(PLAN_LIMITS.overrideValueMax);

interface PlanOverrideFormProps {
    indicatorName: string;
    override: PlanOverride | null;
    /** План дня сейчас (с правкой, если она есть). */
    planOfDay: number | null;
    busy: boolean;
    onSave: (value: number, comment: string | null) => void;
    onDelete: () => void;
}

/**
 * Правка числа плана показателя на этот день (с комментарием) или её
 * снятие. Число и длина комментария — в пределах бэка, иначе текст ошибки
 * и запрос не уходит.
 */
export const PlanOverrideForm = ({
    indicatorName,
    override,
    planOfDay,
    busy,
    onSave,
    onDelete,
}: PlanOverrideFormProps) => {
    const [value, setValue] = useState(override ? String(override.value) : '');
    const [comment, setComment] = useState(override?.comment ?? '');
    const [error, setError] = useState<string | null>(null);

    const save = () => {
        const parsed = planOverrideRequest(value, comment);
        if ('error' in parsed) {
            setError(parsed.error);
            return;
        }
        setError(null);
        onSave(parsed.request.value, parsed.request.comment);
    };

    return (
        <div className="space-y-2 border-t pt-3">
            <p className="text-sm font-medium">{T.overrideTitle}</p>
            <p className="text-xs text-muted-foreground">
                {PLANS_BY_DAY_HINTS.override}
            </p>
            <p className="text-xs">
                {T.overrideFor(indicatorName)} · {T.planOfDay}:{' '}
                {planOfDay === null ? '—' : formatPlanNumber(planOfDay)}
            </p>
            <div className="flex flex-wrap items-center gap-2">
                <Input
                    value={value}
                    onChange={event => setValue(event.target.value)}
                    maxLength={VALUE_MAX_LENGTH}
                    inputMode="decimal"
                    placeholder={T.overrideValue}
                    aria-label={T.overrideValue}
                    className="h-8 w-28 text-xs"
                />
                <Input
                    value={comment}
                    onChange={event => setComment(event.target.value)}
                    maxLength={PLAN_LIMITS.overrideComment}
                    placeholder={T.overrideComment}
                    aria-label={T.overrideComment}
                    className="h-8 min-w-40 flex-1 text-xs"
                />
            </div>
            <div className="flex flex-wrap gap-2">
                <Button
                    size="sm"
                    disabled={busy || value.trim() === ''}
                    onClick={save}
                >
                    {T.saveOverride}
                </Button>
                {override && (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={onDelete}
                    >
                        {T.deleteOverride}
                    </Button>
                )}
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
};
