import { FC } from 'react';
import { EventList } from '@/modules/widgets/EventList';
import { PageShell } from './ui/PageShell';

const EventListPage: FC = () => (
    <PageShell>
        <EventList />
    </PageShell>
);

export default EventListPage;
