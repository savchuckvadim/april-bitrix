import { FC } from 'react';
import { ServiceTypeBadge, TaskDeadline } from '@/modules/entities/EventTask';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';

/** Задача, по которой отчитываются: тип, срок и название. */
export const TaskSummary: FC<{ task: EventTask }> = ({ task }) => (
    <div className="flex flex-col gap-1.5 pt-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {task.type && <ServiceTypeBadge task={task} />}
            <TaskDeadline task={task} />
        </div>
        <p className="text-sm font-medium break-words text-foreground">
            {task.name || task.title}
        </p>
    </div>
);
