'use client';

import { StepNav } from '@workspace/april-ui/navigation';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';
import type { ConnectionStepView } from '../../../lib/view/connection-flow.view';
import {
    attentionTitles,
    wizardNavItems,
} from '../../../lib/view/connection-wizard.view';

interface WizardNavProps {
    steps: readonly ConnectionStepView[];
    current: string;
    onSelect: (code: string) => void;
}

/** Полоса шагов: сделанные с галкой, на любой можно перейти. */
export const WizardNav = ({ steps, current, onSelect }: WizardNavProps) => {
    const attention = attentionTitles(steps);

    return (
        <div className="flex flex-col gap-1.5">
            <StepNav
                steps={wizardNavItems(steps, current)}
                onSelect={onSelect}
                ariaLabel={TEXT.stepsLabel}
                size="compact"
                stretch
            />
            {attention.length > 0 && (
                <p className="text-xs text-warning">
                    {TEXT.attention(attention)}
                </p>
            )}
        </div>
    );
};
