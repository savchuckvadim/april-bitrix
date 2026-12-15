'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { MicroSegmented, MicroSelect } from '@workspace/april-ui';
import {
    cleanPlanComment,
    parsePlanDayReason,
    parsePlanDayShare,
    PLAN_DAY_NO_REASON,
    reasonForShare,
} from '../../lib/plan-day-form.util';
import {
    PLAN_DAY_SHARES,
    type PlanDayShare,
} from '../../lib/plans-by-day.consts';
import {
    PLAN_DAY_SHARE_LABELS,
    PLANS_BY_DAY_HINTS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import type {
    PlanDayMark,
    PlanDayReasonOption,
    PlanDaySaveRequest,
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
    onSave: (day: Omit<PlanDaySaveRequest, 'userId' | 'day'>) => void;
}

/** Отметка дня: был / полдня / не было, причина и комментарий. */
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
                placeholder={T.comment}
                aria-label={T.comment}
                className="h-8 text-xs"
            />
            <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                    onSave({
                        share,
                        reason: reasonForShare(
                            share,
                            parsePlanDayReason(reason),
                        ),
                        comment: cleanPlanComment(comment),
                    })
                }
            >
                {T.saveDay}
            </Button>
        </div>
    );
};
