'use client';

import { useMemo } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { MicroSelect } from '@workspace/april-ui';
import type { PlanEmployee } from '../../hooks/use-plan-employees';
import { usePlanNormForm } from '../../hooks/use-plan-norm-form';
import {
    normEmployeeOptions,
    selectedNormEmployees,
    withoutNormEmployee,
} from '../../lib/plan-norm-recipients.util';
import {
    PLAN_NORM_RECIPIENTS,
    PLAN_NORM_UNITS,
} from '../../lib/plans-by-day.consts';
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
import { PlanNormRecipientsPicker } from './PlanNormRecipientsPicker';
import { PlanNormSelectedEmployees } from './PlanNormSelectedEmployees';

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
 * Новая норма: показатель, кому (все или выбранные сотрудники — сразу
 * несколько), значение, срок и дата начала. Прошлая дата допустима —
 * прошлые планы пересчитаются. «Все сотрудники» — только тому, кто видит
 * всех сотрудников продаж. Значение, дата и выбор — в пределах бэка
 * (planNormRequest), иначе текст ошибки без запроса; принятая норма —
 * итог словами («Норма добавлена 5 сотрудникам.»).
 */
export const PlanNormAddForm = ({
    indicators,
    employees,
    allowCommon,
    today,
    busy,
    onAdd,
}: PlanNormAddFormProps) => {
    const { draft, error, notice, patch, submit } = usePlanNormForm({
        indicators,
        allowCommon,
        today,
        onAdd,
    });
    const options = useMemo(() => normEmployeeOptions(employees), [employees]);

    if (!indicators.length) {
        return (
            <p className="text-sm text-muted-foreground">{T.noIndicators}</p>
        );
    }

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
                <PlanNormRecipientsPicker
                    allowCommon={allowCommon}
                    recipients={draft.recipients}
                    selected={draft.userIds}
                    options={options}
                    onRecipients={recipients => patch({ recipients })}
                    onSelected={userIds => patch({ userIds })}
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
            {draft.recipients === PLAN_NORM_RECIPIENTS.selected && (
                <PlanNormSelectedEmployees
                    items={selectedNormEmployees(draft.userIds, options)}
                    onRemove={userId =>
                        patch({
                            userIds: withoutNormEmployee(draft.userIds, userId),
                        })
                    }
                />
            )}
            {!allowCommon && (
                <p className="text-xs text-muted-foreground">
                    {T.commonForbidden}
                </p>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
            {notice && (
                <p role="status" className="text-xs text-success">
                    {notice}
                </p>
            )}
        </div>
    );
};
