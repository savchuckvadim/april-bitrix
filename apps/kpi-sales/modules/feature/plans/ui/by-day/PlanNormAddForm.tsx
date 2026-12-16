'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { MicroSelect } from '@workspace/april-ui';
import type { PlanEmployee } from '../../hooks/use-plan-employees';
import {
    defaultNormEmployee,
    normEmployeeOptions,
    planNormRequest,
    type PlanNormFormDraft,
} from '../../lib/plan-norm-form.util';
import { PLAN_NORM_UNITS } from '../../lib/plans-by-day.consts';
import {
    PLAN_DAY_MAX,
    PLAN_DAY_MIN,
    PLAN_LIMITS,
    planValueInputLength,
} from '../../lib/plans-by-day.limits';
import {
    PLAN_NORM_UNIT_LABELS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import type { PlanNormAddRequest } from '../../model/plans-by-day.types';

const T = PLANS_BY_DAY_TEXT.add;

const UNIT_OPTIONS = PLAN_NORM_UNITS.map(unit => ({
    value: unit,
    label: PLAN_NORM_UNIT_LABELS[unit],
}));

const VALUE_MAX_LENGTH = planValueInputLength(PLAN_LIMITS.normValueMax);

interface PlanNormAddFormProps {
    indicators: readonly { code: string; name: string }[];
    employees: readonly PlanEmployee[];
    /**
     * Можно задать норму «для всех» (периметр — все сотрудники продаж);
     * нет — такого пункта нет, под формой — кто её задаёт.
     */
    allowCommon: boolean;
    /** Сегодня портала — дата «действует с» по умолчанию. */
    today: string;
    busy: boolean;
    onAdd: (norm: PlanNormAddRequest) => Promise<boolean>;
}

/**
 * Новая норма: показатель, кому (все или сотрудник), значение, срок и дата
 * начала. Прошлая дата допустима — прошлые планы пересчитаются. «Все
 * сотрудники» — только тому, кто видит всех сотрудников продаж. Значение и
 * дата — в пределах бэка (planNormRequest), иначе текст ошибки без запроса.
 */
export const PlanNormAddForm = ({
    indicators,
    employees,
    allowCommon,
    today,
    busy,
    onAdd,
}: PlanNormAddFormProps) => {
    const [draft, setDraft] = useState<PlanNormFormDraft>(() => ({
        code: indicators[0]?.code ?? '',
        employee: defaultNormEmployee(allowCommon, employees),
        value: '',
        unit: 'month',
        validFrom: today,
    }));
    const [error, setError] = useState<string | null>(null);
    const patch = (next: Partial<PlanNormFormDraft>) =>
        setDraft(current => ({ ...current, ...next }));

    if (!indicators.length) {
        return (
            <p className="text-sm text-muted-foreground">{T.noIndicators}</p>
        );
    }

    const submit = async () => {
        const parsed = planNormRequest(
            { ...draft, code: draft.code || (indicators[0]?.code ?? '') },
            allowCommon,
        );
        if ('error' in parsed) {
            setError(parsed.error);
            return;
        }
        setError(null);
        if (await onAdd(parsed.request)) patch({ value: '' });
    };

    return (
        <div className="space-y-2 border-t pt-3">
            <p className="text-xs font-medium">{T.title}</p>
            <div className="flex flex-wrap items-center gap-2">
                <MicroSelect
                    value={draft.code || indicators[0]?.code}
                    options={indicators.map(item => ({
                        value: item.code,
                        label: item.name,
                    }))}
                    onChange={code => patch({ code })}
                    ariaLabel={T.indicator}
                    className="max-w-56"
                />
                <MicroSelect
                    value={draft.employee}
                    options={normEmployeeOptions(allowCommon, employees)}
                    onChange={employee => patch({ employee })}
                    ariaLabel={T.employee}
                    className="max-w-56"
                />
                <Input
                    value={draft.value}
                    onChange={event => patch({ value: event.target.value })}
                    maxLength={VALUE_MAX_LENGTH}
                    inputMode="decimal"
                    placeholder={T.value}
                    aria-label={T.value}
                    className="h-7 w-24 text-xs"
                />
                <MicroSelect
                    value={draft.unit}
                    options={UNIT_OPTIONS}
                    onChange={unit => {
                        const next = PLAN_NORM_UNITS.find(
                            item => item === unit,
                        );
                        if (next) patch({ unit: next });
                    }}
                    ariaLabel={T.unit}
                />
                <label className="flex items-center gap-1 text-xs text-muted-foreground">
                    {T.validFrom}
                    <Input
                        type="date"
                        min={PLAN_DAY_MIN}
                        max={PLAN_DAY_MAX}
                        value={draft.validFrom}
                        onChange={event =>
                            patch({ validFrom: event.target.value })
                        }
                        className="h-7 w-36 text-xs"
                    />
                </label>
                <Button size="sm" disabled={busy} onClick={() => void submit()}>
                    {T.submit}
                </Button>
            </div>
            {!allowCommon && (
                <p className="text-xs text-muted-foreground">
                    {T.commonForbidden}
                </p>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
};
