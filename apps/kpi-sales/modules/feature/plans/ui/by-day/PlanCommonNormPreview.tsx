'use client';

import { Button } from '@workspace/ui/components/button';
import type { PlanCommonNormPreviewStatus } from '../../lib/plan-common-norm-preview.util';
import {
    replacedRows,
    stayRows,
} from '../../lib/plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../../lib/plan-norms-now.texts';
import { newPlanText } from '../../lib/plan-norms-now.util';
import { formatPlanDay } from '../../lib/plan-norms-view.util';
import type { PlanCommonNormPreview as PlanCommonNormPreviewData } from '../../model/plans-by-day.types';
import { PlanCommonNormReplacedList } from './PlanCommonNormReplacedList';
import { PlanCommonNormStaysList } from './PlanCommonNormStaysList';

const T = PLAN_COMMON_NORM_TEXT;

interface PlanCommonNormPreviewProps {
    status: PlanCommonNormPreviewStatus;
    preview: PlanCommonNormPreviewData | null;
    /** Отказ сервера словами; нет — общий текст. */
    error: string | null;
    /** Отмеченные «оставить исключением». */
    keep: readonly number[];
    /** Отмеченные «удалить» будущие личные. */
    remove: readonly string[];
    employeeName: (userId: number | null) => string;
    onToggleKeep: (userId: number) => void;
    onToggleRemove: (id: string) => void;
    onRetry: () => void;
}

/**
 * Предпросмотр под формой: кого норма заменит (галочка «оставить
 * исключением»), кого не из продаж — числом, у кого останется своя
 * (будущую — «удалить») и кто получит план с этой даты впервые. Не
 * удалось — текст сервера и «Проверить ещё раз».
 */
export const PlanCommonNormPreview = ({
    status,
    preview,
    error,
    keep,
    remove,
    employeeName,
    onToggleKeep,
    onToggleRemove,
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
                {error ?? T.previewFailed}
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
    return (
        <div className="space-y-2 text-sm">
            <PlanCommonNormReplacedList
                date={date}
                rows={replacedRows(preview)}
                keep={keep}
                employeeName={employeeName}
                onToggle={onToggleKeep}
            />
            {preview.othersReplaced > 0 && (
                <p className="text-xs text-muted-foreground">
                    {T.others(preview.othersReplaced)}
                </p>
            )}
            <PlanCommonNormStaysList
                rows={stayRows(preview)}
                remove={remove}
                employeeName={employeeName}
                onToggle={onToggleRemove}
            />
            {preview.newPlanUserIds.length > 0 && (
                <p
                    className="text-xs text-muted-foreground"
                    title={T.newPlanHint}
                >
                    {newPlanText(
                        date,
                        preview.newPlanUserIds.map(userId =>
                            employeeName(userId),
                        ),
                    )}
                </p>
            )}
        </div>
    );
};
