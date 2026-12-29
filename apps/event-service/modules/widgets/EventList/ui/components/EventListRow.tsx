import type { FC } from 'react';
import { EventStatusBadge } from '@workspace/april-ui';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { ServiceTypeBadge } from '@/modules/entities/EventTask';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import type { OpenReport } from '../../lib/hooks/use-event-list';
import { EventListActions } from './EventListActions';
import { TaskName } from './TaskName';

export interface EventListRowProps {
    index: number;
    task: EventTask;
    onReport: OpenReport;
}

export const EventListRow: FC<EventListRowProps> = ({
    index,
    task,
    onReport,
}) => (
    <TableRow>
        <TableCell className="text-muted-foreground">{index + 1}.</TableCell>
        {/* Переносится только название: остальное читают с одного взгляда. */}
        <TableCell className="min-w-40 whitespace-normal">
            <TaskName name={task.name} />
        </TableCell>
        <TableCell>
            <ServiceTypeBadge task={task} />
        </TableCell>
        <TableCell className="text-muted-foreground">
            {task.deadline || 'без срока'}
        </TableCell>
        <TableCell>
            {task.deadline && <EventStatusBadge status={task.isExpired} />}
        </TableCell>
        <TableCell>
            <EventListActions task={task} onReport={onReport} />
        </TableCell>
    </TableRow>
);
