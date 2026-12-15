'use client';

import { useState } from 'react';
import type { ConnectionStepCode } from '../../../model';
import {
    initialOpenCodes,
    stepAnchorId,
    type ConnectionStepView,
} from '../../../lib/view/connection-flow.view';
import { ConnectionStepBody } from './ConnectionStepBody';
import { ConnectionStepCard } from './ConnectionStepCard';

interface ConnectionStepListProps {
    portalId: number;
    steps: ConnectionStepView[];
}

/**
 * Шаги сверху вниз. Сразу раскрыт первый шаг, где есть что делать;
 * обновление статусов раскрытые шаги не сворачивает.
 */
export const ConnectionStepList = ({ portalId, steps }: ConnectionStepListProps) => {
    const [open, setOpen] = useState<ReadonlySet<ConnectionStepCode>>(
        () => new Set(initialOpenCodes(steps)),
    );

    const toggle = (code: ConnectionStepCode, isOpen: boolean) =>
        setOpen(prev => {
            const next = new Set(prev);
            if (isOpen) next.add(code);
            else next.delete(code);
            return next;
        });

    const openKeys = () => {
        toggle('app_keys', true);
        document
            .getElementById(stepAnchorId('app_keys'))
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <ol className="flex flex-col gap-4">
            {steps.map((step, index) => (
                <li key={step.code}>
                    <ConnectionStepCard
                        number={index + 1}
                        step={step}
                        open={open.has(step.code)}
                        onOpenChange={isOpen => toggle(step.code, isOpen)}
                    >
                        <ConnectionStepBody
                            portalId={portalId}
                            code={step.code}
                            onOpenKeys={openKeys}
                        />
                    </ConnectionStepCard>
                </li>
            ))}
        </ol>
    );
};
