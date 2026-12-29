import type { FC } from 'react';
import { Button } from '@workspace/ui/components/button';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import type { OpenReport } from '../../lib/hooks/use-event-list';

interface EventListActionsProps {
    task: EventTask;
    onReport: OpenReport;
}

/** Отчёт по задаче: главное действие — последним, у правого края. */
export const EventListActions: FC<EventListActionsProps> = ({
    task,
    onReport,
}) => (
    <div className="flex w-full justify-end gap-2">
        <Button
            size="sm"
            variant="outline"
            onClick={() => onReport(EventItemResultType.NORESULT, task)}
        >
            Не очень
        </Button>
        <Button
            size="sm"
            onClick={() => onReport(EventItemResultType.RESULT, task)}
        >
            Результативный
        </Button>
    </div>
);
