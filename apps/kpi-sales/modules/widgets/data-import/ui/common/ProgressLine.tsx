'use client';

import { Progress } from '@workspace/ui/components/progress';
import { clampPercent, formatImportDone } from '@/modules/entities/data-import';

interface ProgressLineProps {
    /** Что идёт: «Идёт запись», «Ждёт очереди». */
    label: string;
    percent: number | null;
    done?: number;
    total?: number;
}

/** Ход шага: полоса, процент и штуки («120 из 400»). */
export const ProgressLine = ({ label, percent, done, total }: ProgressLineProps) => {
    const value = clampPercent(percent);
    return (
        <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                    {done !== undefined && total !== undefined && total > 0
                        ? `${formatImportDone(done, total)} · ${value}%`
                        : `${value}%`}
                </span>
            </div>
            <Progress value={value} aria-label={label} />
        </div>
    );
};
