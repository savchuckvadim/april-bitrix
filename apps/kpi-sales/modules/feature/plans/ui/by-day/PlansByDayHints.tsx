'use client';

import { SectionCard } from '@workspace/april-ui';
import {
    PLANS_BY_DAY_HINTS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';

const HINTS = [
    PLANS_BY_DAY_HINTS.norm,
    PLANS_BY_DAY_HINTS.unit,
    PLANS_BY_DAY_HINTS.history,
    PLANS_BY_DAY_HINTS.absence,
    PLANS_BY_DAY_HINTS.absenceIndependent,
    PLANS_BY_DAY_HINTS.override,
    PLANS_BY_DAY_HINTS.legacyDifference,
];

/** «Как считается план»: норма и срок, рабочие дни, отсутствия, правки, отличие от прежнего. */
export const PlansByDayHints = () => (
    <SectionCard
        title={PLANS_BY_DAY_TEXT.hintsTitle}
        density="compact"
        collapsible
        defaultOpen={false}
    >
        <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
            {HINTS.map(hint => (
                <li key={hint}>{hint}</li>
            ))}
        </ul>
    </SectionCard>
);
