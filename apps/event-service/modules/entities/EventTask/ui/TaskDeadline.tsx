import type { FC } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { getDeadlineView } from '../lib/deadline-view';
import type { EventTask } from '../types/event-task-type';

export interface TaskDeadlineProps {
    task: Pick<EventTask, 'deadline' | 'isExpired'>;
    className?: string;
}

/** Срок задачи: просроченный и сегодняшний выделены цветом. */
export const TaskDeadline: FC<TaskDeadlineProps> = ({ task, className }) => {
    const view = getDeadlineView(task);
    return (
        <span
            className={cn(
                'whitespace-nowrap text-xs',
                view.className,
                className,
            )}
        >
            {view.text}
        </span>
    );
};
