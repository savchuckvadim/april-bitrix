'use client';

import type { ReactNode } from 'react';
import { SectionCard, ToneBadge } from '@workspace/april-ui';
import {
    stepAnchorId,
    stepHintText,
    stepStatusView,
    type ConnectionStepView,
} from '../../../lib/view/connection-flow.view';

interface ConnectionStepCardProps {
    /** Номер шага на экране, с единицы. */
    number: number;
    step: ConnectionStepView;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Рабочий блок шага — раскрывается по клику на заголовок. */
    children: ReactNode;
}

/** Карточка шага: номер, название, статус, что видно и что сделать; блок шага — раскрывашкой. */
export const ConnectionStepCard = ({
    number,
    step,
    open,
    onOpenChange,
    children,
}: ConnectionStepCardProps) => {
    const status = stepStatusView(step.status);
    const hint = stepHintText(step.hint);

    return (
        <div id={stepAnchorId(step.code)} className="scroll-mt-4">
            <SectionCard
                collapsible
                open={open}
                onOpenChange={onOpenChange}
                title={
                    <span className="flex items-center gap-2">
                        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-xs">
                            {number}
                        </span>
                        {step.title}
                    </span>
                }
                description={
                    step.summary || hint ? (
                        <span className="flex flex-col gap-0.5">
                            {step.summary && <span>{step.summary}</span>}
                            {hint && <span className="text-foreground">{hint}</span>}
                        </span>
                    ) : undefined
                }
                actions={<ToneBadge tone={status.tone}>{status.label}</ToneBadge>}
            >
                {children}
            </SectionCard>
        </div>
    );
};
