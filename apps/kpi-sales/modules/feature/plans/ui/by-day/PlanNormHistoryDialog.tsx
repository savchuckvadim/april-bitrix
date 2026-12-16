'use client';

import { Button } from '@workspace/ui/components/button';
import { GlassDialog } from '@workspace/april-ui';
import {
    canDeleteNorm,
    formatPlanDay,
    formatPlanNumber,
    isBeginningNorm,
    type PlanNormGroupView,
} from '../../lib/plan-norms-view.util';
import {
    PLAN_NORM_STATUS_LABELS,
    PLAN_NORM_UNIT_LABELS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';

const T = PLANS_BY_DAY_TEXT.norms;

interface PlanNormHistoryDialogProps {
    group: PlanNormGroupView | null;
    /** Показатель и кому — для заголовка. */
    title: string;
    busy: boolean;
    /** Можно удалять будущие версии (норма «для всех» — не каждому). */
    canEdit: boolean;
    onDelete: (id: string) => void;
    onClose: () => void;
}

/** История нормы: все версии с датой начала и состоянием; будущую можно удалить. */
export const PlanNormHistoryDialog = ({
    group,
    title,
    busy,
    canEdit,
    onDelete,
    onClose,
}: PlanNormHistoryDialogProps) => (
    <GlassDialog
        open={group !== null}
        onOpenChange={open => !open && onClose()}
        size="sm"
    >
        {group && (
            <div className="flex flex-col gap-3">
                <h3 className="text-base font-semibold">
                    {T.historyTitle(title)}
                </h3>
                <ul className="space-y-1 text-sm">
                    {group.versions.map(norm => (
                        <li
                            key={norm.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b pb-1"
                        >
                            <span>
                                {isBeginningNorm(norm)
                                    ? T.always
                                    : formatPlanDay(norm.validFrom)}
                                {' — '}
                                {formatPlanNumber(norm.value)}{' '}
                                {PLAN_NORM_UNIT_LABELS[norm.periodUnit]}
                                <span className="ml-2 text-xs text-muted-foreground">
                                    {PLAN_NORM_STATUS_LABELS[norm.status]}
                                </span>
                            </span>
                            {canEdit && canDeleteNorm(norm) && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={busy}
                                    title={T.deleteHint}
                                    onClick={() => onDelete(norm.id)}
                                >
                                    {T.delete}
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
                <div className="flex justify-end">
                    <Button variant="outline" size="sm" onClick={onClose}>
                        {T.close}
                    </Button>
                </div>
            </div>
        )}
    </GlassDialog>
);
