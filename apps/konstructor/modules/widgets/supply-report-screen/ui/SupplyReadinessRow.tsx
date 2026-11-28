'use client';

import { Check } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import type { SupplyReadinessId, SupplyReadinessRow as SupplyReadinessRowData } from '@/modules/entities/supply-report-document';

export interface SupplyReadinessRowProps {
    row: SupplyReadinessRowData;
    /** Клик по строке: прокрутить экран к блоку */
    onSelect: (id: SupplyReadinessId) => void;
}

/** Строка чек-листа: блок слева, «заполнено N из M» справа; готовый блок помечен зелёной галочкой. */
export const SupplyReadinessRow = ({ row, onSelect }: SupplyReadinessRowProps) => (
    <li className="-mx-1.5">
        <button
            type="button"
            onClick={() => onSelect(row.id)}
            className="flex w-full cursor-pointer items-baseline justify-between gap-3 rounded-md px-1.5 py-1 text-left text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
            <span className="shrink-0 text-muted-foreground">{row.label}</span>
            <span
                className={cn(
                    'flex min-w-0 items-center justify-end gap-1 text-right text-xs',
                    row.isDone ? 'text-success' : 'text-warning',
                )}
            >
                {row.isDone ? <Check className="size-3.5 shrink-0" aria-label="готово" /> : null}
                <span className="break-words">{row.text}</span>
            </span>
        </button>
    </li>
);
