'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { MicroSegmented, MicroSelect } from '@workspace/april-ui';
import {
    parsePlanDayShare,
    PLAN_DAY_NO_REASON,
    planDayMarkRequest,
    type PlanDayMarkInput,
} from '../../lib/plan-day-form.util';
import {
    PLAN_DAY_SHARES,
    type PlanDayShare,
} from '../../lib/plans-by-day.consts';
import { PLAN_LIMITS } from '../../lib/plans-by-day.limits';
import {
    PLAN_DAY_SHARE_LABELS,
    PLANS_BY_DAY_HINTS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import type {
    PlanDayMark,
    PlanDayReasonOption,
} from '../../model/plans-by-day.types';

const T = PLANS_BY_DAY_TEXT.day;

const SHARE_LABEL: Record<PlanDayShare, string> = {
    1: PLAN_DAY_SHARE_LABELS.full,
    0.5: PLAN_DAY_SHARE_LABELS.half,
    0: PLAN_DAY_SHARE_LABELS.none,
};

const SHARE_OPTIONS = PLAN_DAY_SHARES.map(share => ({
    value: String(share),
    label: SHARE_LABEL[share],
}));

interface PlanDayMarkFormProps {
    mark: PlanDayMark | null;
    reasons: readonly PlanDayReasonOption[];
    busy: boolean;
    onSave: (day: PlanDayMarkInput) => void;
}

/**
 * Отметка дня: был / полдня / не было, причина и комментарий (не длиннее
 * предела бэка — иначе текст ошибки, запрос не уходит).
 */
export const PlanDayMarkForm = ({
    mark,
    reasons,
    busy,
    onSave,
}: PlanDayMarkFormProps) => {
    const [share, setShare] = useState<PlanDayShare>(
        parsePlanDayShare(String(mark?.share ?? 1)) ?? 1,
    );
    const [reason, setReason] = useState<string>(
        mark?.reason ?? PLAN_DAY_NO_REASON,
    );
    const [comment, setComment] = useState(mark?.comment ?? '');
    const [error, setError] = useState<string | null>(null);

    const save = () => {
        const parsed = planDayMarkRequest(share, reason, comment);
        if ('error' in parsed) {
            setError(parsed.error);
            return;
        }
        setError(null);
        onSave(parsed.request);
    };

    return (
        <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
                {PLANS_BY_DAY_HINTS.absence}
            </p>
            <MicroSegmented
                options={SHARE_OPTIONS}
                value={String(share)}
                onChange={value => setShare(parsePlanDayShare(value) ?? 1)}
                ariaLabel={T.shareAria}
            />
            {share !== 1 && (
                <MicroSelect
                    value={reason}
                    options={[
                        { value: PLAN_DAY_NO_REASON, label: T.reason },
                        ...reasons.map(item => ({
                            value: item.code,
                            label: item.name,
                        })),
                    ]}
                    onChange={setReason}
                    ariaLabel={T.reasonAria}
                />
            )}
            <Input
                value={comment}
                onChange={event => setComment(event.target.value)}
                maxLength={PLAN_LIMITS.dayComment}
                placeholder={T.comment}
                aria-label={T.comment}
                className="h-8 text-xs"
            />
            <Button size="sm" disabled={busy} onClick={save}>
                {T.saveDay}
            </Button>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
};
