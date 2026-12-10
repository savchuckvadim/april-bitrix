'use client';

import { FC, useId } from 'react';
import { Label } from '@workspace/ui/components/label';
import { useThemeTraits, type PlanTypeView } from '@workspace/theme';
import type { EventPlanCall } from '@/modules/entities/EventPlan';
import { PlanTypeRadio } from './PlanTypeRadio';
import { PlanTypeButtons } from './PlanTypeButtons';
import { PlanTypeSelect } from './PlanTypeSelect';

interface PlanTypeFieldProps {
    items: EventPlanCall[];
    value: string | undefined;
    onChange: (value: string) => void;
    /** Окно «Осталось заполнить»: без своей подписи — её даёт пункт окна. */
    compact?: boolean;
    /**
     * Вид выбора. По умолчанию — из черт текущей схемы (planTypeView);
     * явное значение — для тестов разметки.
     */
    view?: PlanTypeView;
}

/**
 * Выбор типа планируемого события — один вход для колонки плана и окна
 * «Осталось заполнить». Вид задаёт схема:
 *  · radio — список с иконками и цветом типа (классические схемы, как было);
 *  · buttons — крупные плитки без иконок («Битрикс»);
 *  · select — выпадающий список («Белая»).
 */
export const PlanTypeField: FC<PlanTypeFieldProps> = ({
    view,
    compact = false,
    ...control
}) => {
    const traits = useThemeTraits();
    const labelId = useId();
    const resolved = view ?? traits.planTypeView;

    if (resolved === 'radio') {
        return <PlanTypeRadio compact={compact} {...control} />;
    }

    const Control = resolved === 'buttons' ? PlanTypeButtons : PlanTypeSelect;

    return (
        <div className="space-y-1.5">
            {!compact && (
                <Label id={labelId} className="text-xs font-semibold">
                    Тип события
                </Label>
            )}
            <Control {...control} labelId={compact ? undefined : labelId} />
        </div>
    );
};
