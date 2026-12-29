import { FC } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { ServiceSignalReport } from '@/modules/features/ServiceSiganal';
import { useEventItem } from '../lib/hooks/use-event-item';
import ActionMenu from './components/ActionMenu';
import ServiceMenu from './components/ServiceMenu';

const EventItem: FC = () => {
    const {
        isSignalOpen,
        isSmallDisplay,
        inEntityCard,
        inCallCard,
        send,
        cancel,
    } = useEventItem();

    return (
        <div
            className={cn(
                'w-full rounded-xl bg-card p-2',
                inEntityCard && 'shadow-sm',
                inCallCard && 'border border-border',
            )}
        >
            <div className="flex flex-wrap gap-2 p-2">
                {isSignalOpen ? (
                    <ServiceSignalReport type="info" withClose={true} />
                ) : (
                    <ServiceMenu isSmallDisplay={isSmallDisplay} />
                )}
                <ActionMenu send={send} cancel={cancel} />
                <div className="min-h-[10px]" />
            </div>
        </div>
    );
};

export default EventItem;
