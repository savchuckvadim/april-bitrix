import type { FC } from 'react';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import type { OpenReport } from '../../lib/hooks/use-event-list';
import { EventCard } from './EventCard';

interface EventCardsProps {
    tasks: EventTask[];
    onReport: OpenReport;
}

export const EventCards: FC<EventCardsProps> = ({ tasks, onReport }) => (
    <ul className="grid gap-3 md:grid-cols-2">
        {tasks.map(task => (
            <li key={task.id} className="min-w-0">
                <EventCard task={task} onReport={onReport} />
            </li>
        ))}
    </ul>
);
