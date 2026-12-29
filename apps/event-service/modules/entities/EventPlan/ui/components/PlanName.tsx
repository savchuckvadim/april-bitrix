import { FC } from 'react';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { usePlanService } from '../../lib/hooks/use-plan-service';
import { EV_PLAN_SERVICE_PROP } from '../../type/event-plan-service-type';

const FIELD_ID = 'plan-name';
const ERROR_ID = `${FIELD_ID}-error`;

/** Название следующего события; пустым его не отправить. */
export const PlanName: FC = () => {
    const { plan, nameError, changePlan, clearNameError } = usePlanService();

    const change = (value: string) => {
        clearNameError();
        changePlan(EV_PLAN_SERVICE_PROP.NAME, value);
    };

    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={FIELD_ID}>Название — что нужно сделать</Label>
            <Input
                id={FIELD_ID}
                value={plan[EV_PLAN_SERVICE_PROP.NAME]}
                onChange={event => change(event.target.value)}
                onFocus={clearNameError}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? ERROR_ID : undefined}
            />
            {nameError && (
                <p id={ERROR_ID} className="text-xs text-destructive">
                    {nameError}
                </p>
            )}
        </div>
    );
};
