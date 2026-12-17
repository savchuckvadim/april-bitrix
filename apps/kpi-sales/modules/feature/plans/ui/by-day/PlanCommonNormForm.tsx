'use client';

import type { ReactNode } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { MicroSelect } from '@workspace/april-ui';
import type { PlanCommonNormDraft } from '../../lib/plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../../lib/plan-norms-now.texts';
import {
    PLAN_COMMON_NORM_DAY_MIN,
    PLAN_NORM_UNITS,
} from '../../lib/plans-by-day.consts';
import {
    PLAN_DAY_MAX,
    PLAN_LIMITS,
    planValueInputLength,
} from '../../lib/plans-by-day.limits';
import { PLAN_NORM_UNIT_LABELS } from '../../lib/plans-by-day.texts';

const T = PLAN_COMMON_NORM_TEXT;

const UNIT_OPTIONS = PLAN_NORM_UNITS.map(unit => ({
    value: unit,
    label: PLAN_NORM_UNIT_LABELS[unit],
}));

const VALUE_MAX_LENGTH = planValueInputLength(PLAN_LIMITS.normValueMax);

interface PlanCommonNormFormProps {
    /** Название показателя (заполнен, не меняется). */
    indicatorName: string;
    draft: PlanCommonNormDraft;
    onPatch: (next: Partial<PlanCommonNormDraft>) => void;
    /** Предпросмотр: кого заменит, кто останется своим, кто получит план. */
    preview: ReactNode;
    /** Дата «всегда» и раньше — почему так нельзя; иначе null. */
    dateError: string | null;
    /** Ошибка проверки или ответа сервера. */
    error: string | null;
    busy: boolean;
    onSubmit: () => void;
    onCancel: () => void;
}

/**
 * «Одна норма для всех»: показатель (заполнен), кому — все сотрудники,
 * значение, срок и «действует с» (не раньше 02.01.2000: с «всегда» общая
 * никого не заменит); под формой — предпросмотр.
 */
export const PlanCommonNormForm = ({
    indicatorName,
    draft,
    onPatch,
    preview,
    dateError,
    error,
    busy,
    onSubmit,
    onCancel,
}: PlanCommonNormFormProps) => (
    <div className="flex flex-col gap-3">
        <h3 className="text-base font-semibold">{T.title(indicatorName)}</h3>
        <p className="text-sm">{T.who}</p>
        <div className="flex flex-wrap items-center gap-2">
            <Input
                value={draft.value}
                onChange={event => onPatch({ value: event.target.value })}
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
                    const next = PLAN_NORM_UNITS.find(item => item === unit);
                    if (next) onPatch({ unit: next });
                }}
                ariaLabel={T.unit}
            />
            <label
                className="flex items-center gap-1 text-xs text-muted-foreground"
                title={T.validFromHint}
            >
                {T.validFrom}
                <Input
                    type="date"
                    min={PLAN_COMMON_NORM_DAY_MIN}
                    max={PLAN_DAY_MAX}
                    value={draft.validFrom}
                    onChange={event =>
                        onPatch({ validFrom: event.target.value })
                    }
                    className="h-7 w-36 text-xs"
                />
            </label>
        </div>
        {dateError ? (
            <p className="text-xs text-destructive">{dateError}</p>
        ) : (
            preview
        )}
        {error && error !== dateError && (
            <p className="text-xs text-destructive">{error}</p>
        )}
        <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={onCancel}>
                {T.cancel}
            </Button>
            <Button size="sm" disabled={busy} onClick={onSubmit}>
                {T.submit}
            </Button>
        </div>
    </div>
);
