import { FC } from 'react';
import { Label } from '@workspace/ui/components/label';
import { SERVICE_EVENT_CATALOG } from '../lib/service-event-catalog';
import { useServiceResults } from '../lib/use-service-results';
import { ResultChip } from './components/ResultChip';

const LABEL_ID = 'report-results';

/** Результаты звонка: отметить можно несколько. */
export const ServiceResults: FC = () => {
    const { results, taskEventType, toggle } = useServiceResults();

    return (
        <div
            role="group"
            aria-labelledby={LABEL_ID}
            className="flex flex-col gap-2.5"
        >
            <Label asChild>
                <span id={LABEL_ID}>Результаты</span>
            </Label>
            <div className="flex flex-wrap gap-2.5">
                {SERVICE_EVENT_CATALOG.map(({ code, name, tone }) => (
                    <ResultChip
                        key={code}
                        name={name}
                        tone={tone}
                        isDone={results[code]}
                        isLocked={code === taskEventType}
                        onToggle={() => toggle(code)}
                    />
                ))}
            </div>
        </div>
    );
};
