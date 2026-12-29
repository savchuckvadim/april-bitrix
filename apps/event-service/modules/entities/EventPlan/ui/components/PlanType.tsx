import { FC } from 'react';
import { SelectField } from '@workspace/april-ui/fields';
import { usePlanService } from '../../lib/hooks/use-plan-service';
import { EV_PLAN_SERVICE_PROP } from '../../type/event-plan-service-type';

/** Тип следующего события; вместе с ним меняются инициатива и средство. */
export const PlanType: FC = () => {
    const { plan, changePlan } = usePlanService();
    const { items, current } = plan[EV_PLAN_SERVICE_PROP.TYPE];

    return (
        <SelectField
            id="plan-type"
            label="Тип звонка"
            options={items.map(({ id, name }) => ({
                value: String(id),
                label: name,
            }))}
            value={String(current.id)}
            onChange={id => changePlan(EV_PLAN_SERVICE_PROP.TYPE, id)}
            className="*:data-[slot=select-trigger]:w-full"
        />
    );
};
