'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { cabinetGuideStepHref } from '@/modules/entities/cabinet-guide/consts/cabinet-guide.const';
import { GuideLink } from '@/modules/shared/ui/guide';
import { StepNumber } from '@/modules/shared/ui/step-number';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';
import {
    stepHintText,
    stepStatusView,
    type ConnectionStepView,
} from '../../../lib/view/connection-flow.view';
import {
    stepDescription,
    type StepNeighbours,
} from '../../../lib/view/connection-wizard.view';
import type { ConnectionOrigin } from '../../../model';
import { WizardFooter } from './WizardFooter';
import { WizardStepBody } from './WizardStepBody';

interface WizardStepCardProps {
    /** Номер шага на экране, с единицы. */
    number: number;
    portalId: number;
    step: ConnectionStepView;
    origin: ConnectionOrigin | null;
    neighbours: StepNeighbours;
    onOpen: (code: string) => void;
}

/** Открытый шаг: что это, что сейчас, что сделать — и рабочий блок. */
export const WizardStepCard = ({
    number,
    portalId,
    step,
    origin,
    neighbours,
    onOpen,
}: WizardStepCardProps) => {
    const status = stepStatusView(step.status, step.waiting);
    const hint = stepHintText(step.hint);

    return (
        <SectionCard
            title={
                <span className="flex items-center gap-2">
                    <StepNumber value={number} />
                    {step.title}
                </span>
            }
            description={stepDescription(step.code) ?? undefined}
            actions={<ToneBadge tone={status.tone}>{status.label}</ToneBadge>}
        >
            <div className="flex flex-col items-start gap-1 text-sm">
                {step.summary && (
                    <p>
                        <span className="text-muted-foreground">
                            {TEXT.summaryLabel}
                        </span>{' '}
                        {step.summary}
                    </p>
                )}
                {hint && <p className="font-medium">{hint}</p>}
                <GuideLink
                    link={{
                        title: TEXT.stepGuideLink,
                        href: cabinetGuideStepHref(step.code),
                    }}
                />
            </div>
            <div className="border-t pt-4">
                <WizardStepBody
                    portalId={portalId}
                    code={step.code}
                    status={step.status}
                    origin={origin}
                />
            </div>
            <WizardFooter neighbours={neighbours} onOpen={onOpen} />
        </SectionCard>
    );
};
