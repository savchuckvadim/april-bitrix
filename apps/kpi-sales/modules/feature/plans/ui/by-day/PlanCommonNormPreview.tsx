'use client';

import { Button } from '@workspace/ui/components/button';
import { Checkbox } from '@workspace/ui/components/checkbox';
import type { PlanCommonNormPreviewStatus } from '../../lib/plan-common-norm-preview.util';
import { replacedRows } from '../../lib/plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../../lib/plan-norms-now.texts';
import { normSinceShort } from '../../lib/plan-norms-now.util';
import { formatPlanDay, normValueText } from '../../lib/plan-norms-view.util';
import type { PlanCommonNormPreview as PlanCommonNormPreviewData } from '../../model/plans-by-day.types';

const T = PLAN_COMMON_NORM_TEXT;

interface PlanCommonNormPreviewProps {
    status: PlanCommonNormPreviewStatus;
    preview: PlanCommonNormPreviewData | null;
    /** Отмеченные «оставить исключением». */
    keep: readonly number[];
    employeeName: (userId: number | null) => string;
    onToggle: (userId: number) => void;
    onRetry: () => void;
}

/**
 * Предпросмотр под формой: «С 01.12.2026 эта норма заменит личные нормы:»
 * — по сотруднику с его нормой и галочкой «оставить исключением»; кого не
 * показать по имени — числом.
 */
export const PlanCommonNormPreview = ({
    status,
    preview,
    keep,
    employeeName,
    onToggle,
    onRetry,
}: PlanCommonNormPreviewProps) => {
    if (status === 'loading') {
        return (
            <p className="text-xs text-muted-foreground">{T.previewLoading}</p>
        );
    }
    if (status === 'error') {
        return (
            <p className="flex flex-wrap items-center gap-2 text-xs text-destructive">
                {T.previewFailed}
                <Button
                    variant="outline"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={onRetry}
                >
                    {T.previewRetry}
                </Button>
            </p>
        );
    }
    if (!preview) return null;
    const date = formatPlanDay(preview.validFrom);
    const rows = replacedRows(preview);
    return (
        <div className="space-y-1 text-sm">
            <p className="text-xs text-muted-foreground">
                {rows.length
                    ? T.previewTitle(date)
                    : T.previewNone(date)}
            </p>
            {rows.length > 0 && (
                <ul className="max-h-[40vh] space-y-1 overflow-auto">
                    {rows.map(({ userId, norm }) => {
                        const name = employeeName(userId);
                        return (
                            <li
                                key={norm.id}
                                className="flex flex-wrap items-center justify-between gap-2"
                            >
                                <span>
                                    {name}{' '}
                                    <span className="text-muted-foreground">
                                        {`(${normValueText(norm)}, ${normSinceShort(norm)})`}
                                    </span>
                                </span>
                                <label className="flex items-center gap-1 text-xs">
                                    <Checkbox
                                        checked={keep.includes(userId)}
                                        onCheckedChange={() => onToggle(userId)}
                                        aria-label={T.keepAria(name)}
                                    />
                                    {T.keep}
                                </label>
                            </li>
                        );
                    })}
                </ul>
            )}
            {rows.length > 0 && (
                <p className="text-xs text-muted-foreground">{T.keepHint}</p>
            )}
            {preview.othersReplaced > 0 && (
                <p className="text-xs text-muted-foreground">
                    {T.others(preview.othersReplaced)}
                </p>
            )}
        </div>
    );
};
