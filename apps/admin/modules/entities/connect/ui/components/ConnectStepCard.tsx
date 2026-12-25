import { SectionCard } from '@workspace/april-ui/surfaces';
import { GuideLink } from '@/modules/shared/ui/guide';
import { StepNumber } from '@/modules/shared/ui/step-number';
import { CONNECT_TEXT } from '../../consts/connect-steps.const';
import type { ConnectStep } from '../../model';

interface ConnectStepCardProps {
    /** Номер шага на экране, с единицы. */
    number: number;
    step: ConnectStep;
}

/** Карточка шага: номер, что сделать, где это делается и ссылка туда. */
export const ConnectStepCard = ({ number, step }: ConnectStepCardProps) => (
    <SectionCard
        className="h-full"
        title={
            <span className="flex items-center gap-2">
                <StepNumber value={number} />
                {step.title}
            </span>
        }
    >
        <p className="text-sm">{step.text}</p>
        {step.portalTab && (
            <p className="text-sm text-muted-foreground">
                {CONNECT_TEXT.place(step.portalTab)}
            </p>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1">
            {step.links.map(link => (
                <GuideLink key={link.href} link={link} />
            ))}
        </div>
    </SectionCard>
);
