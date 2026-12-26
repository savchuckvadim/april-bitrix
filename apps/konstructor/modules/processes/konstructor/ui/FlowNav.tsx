'use client';

import type { ReactNode } from 'react';
import { StepNav } from '@workspace/april-ui/navigation';
import { cn } from '@workspace/ui/lib/utils';
import { useFlowNav, type UseFlowNavParams } from '../hooks/use-flow-nav';

export interface FlowNavProps extends UseFlowNavParams {
    /** Вкладка карточки CRM: самая низкая полоса, шаги точками без цифр */
    compact?: boolean;
    /** Объявление под шагами: липнет вместе с плашкой (например, «Сделка не сохранена») */
    notice?: ReactNode;
}

/**
 * Степпер шагов сборки: липкий под шапкой приложения, на её ширину и с теми же
 * полями — края не зависят от ширины экрана шага (она у шагов разная). Во
 * вкладке карточки CRM — компактный: самая низкая полоса, вместо кружков с
 * номером точки (цифры в такой строке мельчили), подписи шагов на месте.
 * Объявления экранов (`notice`) стоят в той же липкой плашке под шагами.
 */
export const FlowNav = ({ compact: isSmall = false, notice, onStep }: FlowNavProps) => {
    const flow = useFlowNav({ onStep });

    return (
        <div
            className={cn(
                'sticky top-0 z-10 border-b bg-background/95 backdrop-blur',
                isSmall ? 'px-3 py-0.5' : 'px-4 py-2 lg:px-6',
            )}
        >
            <StepNav
                steps={flow.steps}
                tone={flow.tone}
                onSelect={flow.select}
                ariaLabel="Шаги сборки предложения"
                size={isSmall ? 'compact' : 'default'}
                marker={isSmall ? 'dot' : 'number'}
                stretch
            />
            {notice}
        </div>
    );
};
