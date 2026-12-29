import { FC } from 'react';
import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { useIsSmallDisplay } from '@/modules/app/lib/hooks/use-is-small-display';
import EventListHeader from './components/EventListHeader';
import { EventListRow } from './components/EventListRow';
import { useEventList } from '../lib/hooks/use-event-list';
import { getEventTypeClass } from '../lib/event-type-color';

const EventList: FC = () => {
    const { tasks, setResultMenuStatus } = useEventList();
    const isSmallDisplay = useIsSmallDisplay();

    return (
        <div className="p-2 pt-0">
            <EventListHeader />
            <div className="w-full overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>#</TableHead>
                            <TableHead>Что надо сделать</TableHead>
                            <TableHead>Тип</TableHead>
                            <TableHead>Крайний срок</TableHead>
                            {!isSmallDisplay && (
                                <TableHead>Текущий статус</TableHead>
                            )}
                            <TableHead>Действие</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {tasks.map((task, i) => (
                            <EventListRow
                                key={`table-row-${task.id}`}
                                task={task}
                                setResultMenuStatus={setResultMenuStatus}
                                isSmallDisplay={isSmallDisplay}
                                getEvClass={getEventTypeClass}
                                i={i}
                            />
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
};

export default EventList;
