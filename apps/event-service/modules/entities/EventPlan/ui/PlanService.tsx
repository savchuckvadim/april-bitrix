import { FC } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Switch } from '@workspace/ui/components/switch';
import { usePlanService } from '../lib/hooks/use-plan-service';
import { EV_PLAN_SERVICE_PROP } from '../type/event-plan-service-type';
import { PlanFields } from './components/PlanFields';

/** План следующего события; выключен — событие не назначается. */
const PlanService: FC = () => {
    const { plan, isPostponing, toggleActive } = usePlanService();
    const isActive = plan[EV_PLAN_SERVICE_PROP.IS_ACTIVE];

    return (
        <SectionCard
            title={isPostponing ? 'Перенос' : 'Планирование'}
            density="compact"
            contentClassName="flex flex-col gap-3 space-y-0"
            actions={
                <Switch
                    checked={isActive}
                    onCheckedChange={toggleActive}
                    aria-label={
                        isPostponing
                            ? 'Перенести событие'
                            : 'Запланировать следующее событие'
                    }
                />
            }
        >
            {isActive ? (
                <PlanFields isPostponing={isPostponing} />
            ) : (
                <p className="text-sm text-muted-foreground">
                    Следующее событие не планируется
                </p>
            )}
        </SectionCard>
    );
};

export default PlanService;
