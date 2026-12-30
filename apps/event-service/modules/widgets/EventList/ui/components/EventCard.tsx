import type { FC } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { ServiceTypeBadge, TaskDeadline } from '@/modules/entities/EventTask';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import type { OpenReport } from '../../lib/hooks/use-event-list';
import { EventListActions } from './EventListActions';
import { TaskName } from './TaskName';

interface EventCardProps {
    task: EventTask;
    onReport: OpenReport;
}

/** Карточки одного ряда — одной высоты, поэтому кнопки прижаты к низу. */
export const EventCard: FC<EventCardProps> = ({ task, onReport }) => (
    <SectionCard
        density="compact"
        className="h-full"
        contentClassName="flex-1"
        footer={<EventListActions task={task} onReport={onReport} />}
    >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <ServiceTypeBadge task={task} />
            <TaskDeadline task={task} className="ml-auto" />
        </div>
        <TaskName name={task.name} />
    </SectionCard>
);
