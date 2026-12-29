import type { FC } from 'react';
import { RefreshCcw } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { SkapImportControls } from '@workspace/skap';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { CreateEventButton } from './CreateEventButton';

interface EventListHeaderProps {
    onReload: () => void;
    onCreate: () => void;
}

export const EventListHeader: FC<EventListHeaderProps> = ({
    onReload,
    onCreate,
}) => {
    const domain = useAppSelector(state => state.app.domain);

    return (
        <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2 sm:items-center">
                <IconAction
                    icon={RefreshCcw}
                    label="Обновить список"
                    size="md"
                    side="bottom"
                    align="start"
                    onClick={onReload}
                />
                <SkapImportControls domain={domain} />
            </div>
            <CreateEventButton onClick={onCreate} />
        </div>
    );
};
