import { FC } from 'react';
import { EventItem } from '@/modules/widgets/EventItem';
import { PageShell } from './ui/PageShell';

const EventItemPage: FC = () => (
    <PageShell>
        <EventItem />
    </PageShell>
);

export default EventItemPage;
