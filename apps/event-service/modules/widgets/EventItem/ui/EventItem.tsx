import { FC } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { useEventItem } from '../lib/hooks/use-event-item';
import ActionMenu from './components/ActionMenu';
import ServiceMenu from './components/ServiceMenu';
import SignalMenu from './components/SignalMenu';

const EventItem: FC = () => {
    const {
        isSignalOpen,
        inEntityCard,
        inCallCard,
        isSending,
        message,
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
                {isSignalOpen ? <SignalMenu /> : <ServiceMenu />}
                <ActionMenu
                    isSending={isSending}
                    message={message}
                    send={send}
                    cancel={cancel}
                />
                <div className="min-h-[10px]" />
            </div>
        </div>
    );
};

export default EventItem;
