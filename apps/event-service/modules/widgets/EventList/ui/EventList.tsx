import { FC } from 'react';
import { EmptyState } from '@workspace/april-ui/feedback';
import useWindowSize from '@/modules/app/lib/hooks/display';
import { useEventList } from '../lib/hooks/use-event-list';
import { getEventListView } from '../lib/list-view';
import { CreateEventButton } from './components/CreateEventButton';
import { EventCards } from './components/EventCards';
import { EventListHeader } from './components/EventListHeader';
import { EventTable } from './components/EventTable';

/** Открытые события компании: по каждому можно отчитаться, новое — создать. */
const EventList: FC = () => {
    const { tasks, openReport, createEvent, reload } = useEventList();
    const { width } = useWindowSize();

    const Tasks =
        getEventListView(tasks.length, width) === 'cards'
            ? EventCards
            : EventTable;

    return (
        <div className="space-y-3">
            <EventListHeader onReload={reload} onCreate={createEvent} />
            {tasks.length > 0 ? (
                <Tasks tasks={tasks} onReport={openReport} />
            ) : (
                <EmptyState
                    title="Открытых событий нет"
                    actions={
                        <CreateEventButton
                            variant="outline"
                            onClick={createEvent}
                        />
                    }
                />
            )}
        </div>
    );
};

export default EventList;
