import { CONNECT_STEPS, CONNECT_TEXT } from '../../consts/connect-steps.const';
import { ConnectStepCard } from './ConnectStepCard';

/** Девять шагов подключения клиента по порядку. */
export const ConnectStepList = () => (
    <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{CONNECT_TEXT.stepsHint}</p>
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {CONNECT_STEPS.map((step, index) => (
                <li key={step.code}>
                    <ConnectStepCard number={index + 1} step={step} />
                </li>
            ))}
        </ol>
    </div>
);
