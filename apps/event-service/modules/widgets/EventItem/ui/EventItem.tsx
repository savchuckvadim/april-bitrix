import { FC } from 'react';
import { PlanService } from '@/modules/entities/EventPlan';
import { useEventItem } from '../lib/hooks/use-event-item';
import { ItemActions } from './components/ItemActions';
import { ReportCard } from './components/ReportCard';

/** Поля из разных наборов подписаны по-разному — в форме подписи одни. */
const FIELD_LABELS =
    '[&_[data-slot=label]]:text-xs [&_[data-slot=label]]:leading-4 [&_[data-slot=label]]:font-semibold';

/** Форма отчёта: слева — что было, справа — что дальше и отправка. */
const EventItem: FC = () => {
    const actions = useEventItem();

    return (
        <div className={FIELD_LABELS}>
            <div
                data-card-stack
                className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:grid-cols-[minmax(0,1fr)_28rem]"
            >
                <ReportCard />
                <div
                    data-card-stack
                    className="flex min-w-0 flex-col gap-3 md:sticky md:top-3 md:self-start"
                >
                    <PlanService />
                    <ItemActions variant="column" {...actions} />
                </div>
            </div>
            <ItemActions variant="bar" {...actions} />
        </div>
    );
};

export default EventItem;
