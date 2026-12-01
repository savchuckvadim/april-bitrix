'use client';

import { ChevronDown } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';

export interface SummaryCollapseToggleProps {
    headline: string;
    expanded: boolean;
    onToggle: () => void;
}

/** Строка-переключатель свёрнутой сводки: комплект и доступ, справа «Подробнее» или «Свернуть». */
export const SummaryCollapseToggle = ({ headline, expanded, onToggle }: SummaryCollapseToggleProps) => (
    <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-baseline justify-between gap-3 rounded-sm text-left text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
        <span className={cn('min-w-0 font-medium', expanded && 'text-muted-foreground')}>{headline}</span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            {expanded ? 'Свернуть' : 'Подробнее'}
            <ChevronDown aria-hidden className={cn('size-3.5 transition-transform', expanded && 'rotate-180')} />
        </span>
    </button>
);
