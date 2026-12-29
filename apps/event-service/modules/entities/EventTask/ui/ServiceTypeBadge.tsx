import type { FC } from 'react';
import { ToneBadge } from '@workspace/april-ui/badges';
import { getServiceEventTone } from '@/modules/entities/ServiceResults/lib/service-event-catalog';
import type { EventTask } from '../types/event-task-type';

export interface ServiceTypeBadgeProps {
    task: Pick<EventTask, 'type' | 'eventType'>;
    className?: string;
}

/** Тип события задачи в цвете каталога сервисных событий. */
export const ServiceTypeBadge: FC<ServiceTypeBadgeProps> = ({
    task,
    className,
}) => (
    <ToneBadge
        tone={getServiceEventTone(task.eventType)}
        variant="soft"
        className={className}
    >
        {task.type}
    </ToneBadge>
);
