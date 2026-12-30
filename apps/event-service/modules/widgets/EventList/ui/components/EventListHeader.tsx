import type { FC } from 'react';
import { RefreshCcw } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { CreateEventButton } from './CreateEventButton';

interface EventListHeaderProps {
    onReload: () => void;
    onCreate: () => void;
}

export const EventListHeader: FC<EventListHeaderProps> = ({
    onReload,
    onCreate,
}) => (
    <div className="flex items-center justify-between gap-2">
        <IconAction
            icon={RefreshCcw}
            label="Обновить список"
            size="md"
            side="bottom"
            align="start"
            onClick={onReload}
        />
        <CreateEventButton onClick={onCreate} />
    </div>
);
