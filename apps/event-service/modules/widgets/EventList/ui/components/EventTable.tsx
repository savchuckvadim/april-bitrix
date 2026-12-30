import type { FC } from 'react';
import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import type { OpenReport } from '../../lib/hooks/use-event-list';
import { EventListRow } from './EventListRow';

interface EventTableProps {
    tasks: EventTask[];
    onReport: OpenReport;
}

export const EventTable: FC<EventTableProps> = ({ tasks, onReport }) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Что надо сделать</TableHead>
                <TableHead>Тип</TableHead>
                <TableHead>Крайний срок</TableHead>
                <TableHead>Текущий статус</TableHead>
                <TableHead className="text-right">Действие</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {tasks.map((task, index) => (
                <EventListRow
                    key={task.id}
                    index={index}
                    task={task}
                    onReport={onReport}
                />
            ))}
        </TableBody>
    </Table>
);
