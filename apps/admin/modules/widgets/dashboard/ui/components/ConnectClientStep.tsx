import { GuideLink } from '@/modules/shared/ui/guide';
import { StepNumber } from '@/modules/shared/ui/step-number';
import type { DashboardConnectStep } from '../../model';

interface ConnectClientStepProps {
    /** Номер шага на экране, с единицы. */
    number: number;
    step: DashboardConnectStep;
}

/** Шаг подключения клиента: номер, что это и куда идти. */
export const ConnectClientStep = ({ number, step }: ConnectClientStepProps) => (
    <li className="flex flex-col gap-2 rounded-lg border p-4">
        <div className="flex items-center gap-2 font-medium">
            <StepNumber value={number} />
            {step.title}
        </div>
        <p className="text-sm text-muted-foreground">{step.text}</p>
        <div className="mt-auto space-y-1">
            <GuideLink link={step.link} />
            {step.note && (
                <p className="text-xs text-muted-foreground">{step.note}</p>
            )}
        </div>
    </li>
);
