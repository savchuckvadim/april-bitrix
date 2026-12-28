'use client';

import { cn } from '@workspace/ui/lib/utils';
import { AutoHint } from '@/modules/shared/ui';
import type { SummaryFact } from '../lib/build-summary.util';

export interface SummaryFactsProps {
    facts: SummaryFact[];
}

/**
 * Список «подпись — значение» саммари: в колонку, длинное переносится. У
 * значения с полным текстом проблемы подсказка открывается сама.
 */
export const SummaryFacts = ({ facts }: SummaryFactsProps) => (
    <dl className="flex flex-col gap-2 text-sm">
        {facts.map(fact => (
            <div key={fact.label} className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">{fact.label}</dt>
                <dd
                    className={cn(
                        'min-w-0 text-right font-medium',
                        fact.isWarning && 'text-warning',
                        fact.isError && 'text-destructive',
                    )}
                >
                    <AutoHint message={fact.hint ?? null}>{fact.value}</AutoHint>
                </dd>
            </div>
        ))}
    </dl>
);
