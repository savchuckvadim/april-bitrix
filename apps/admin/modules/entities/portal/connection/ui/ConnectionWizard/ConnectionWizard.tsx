'use client';

import { useConnectionFlow } from '../../lib/hooks/use-connection-flow';
import { useConnectionStep } from '../../lib/hooks/use-connection-step';
import { useRefreshOnActions } from '../../lib/hooks/use-refresh-on-actions';
import { findStep, neighbourSteps } from '../../lib/view/connection-wizard.view';
import { ApprovalNotice } from './components/ApprovalNotice';
import { WizardHeader } from './components/WizardHeader';
import { WizardNav } from './components/WizardNav';
import { WizardStepCard } from './components/WizardStepCard';

interface ConnectionWizardProps {
    portalId: number;
}

/**
 * Мастер подключения портала к April: девять шагов, по одному на экране.
 * Открытый шаг — в адресе (`?step=`), прогресс — только на сервере. Один и
 * тот же мастер в разделе «Подключение» и на вкладке портала.
 *
 * Читает адрес страницы, поэтому живёт внутри `Suspense` (см. ConnectionWizardRoute).
 */
export const ConnectionWizard = ({ portalId }: ConnectionWizardProps) => {
    const connection = useConnectionFlow(portalId);
    const { state, steps, flow } = connection;
    const { code, open } = useConnectionStep(steps, state === 'ready');
    useRefreshOnActions(portalId);

    const step = code === null ? null : findStep(steps, code);

    return (
        <div className="flex flex-col gap-4">
            <WizardHeader
                portalId={portalId}
                state={state}
                steps={steps}
                flow={flow}
                error={connection.error}
                isFetching={connection.isFetching}
                onRefresh={connection.refetch}
            />
            {flow && <ApprovalNotice flow={flow} />}
            {step && (
                <>
                    <WizardNav
                        steps={steps}
                        current={step.code}
                        onSelect={open}
                    />
                    {/* key: у нового шага — чистые формы, без ввода с прошлого. */}
                    <WizardStepCard
                        key={step.code}
                        number={steps.indexOf(step) + 1}
                        portalId={portalId}
                        step={step}
                        origin={flow?.origin ?? null}
                        neighbours={neighbourSteps(steps, step.code)}
                        onOpen={open}
                    />
                </>
            )}
        </div>
    );
};
