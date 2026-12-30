import { FC } from 'react';
import { MicroSegmented, SelectField } from '@workspace/april-ui/fields';
import { Label } from '@workspace/ui/components/label';
import type { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { useCommunication } from '../lib/use-communication';

/** Кто вышел на связь и каким способом — у отчёта и у плана свои. */
const Communication: FC<{ from: EV_TARGET }> = ({ from }) => {
    const {
        isShown,
        initiative,
        initiativeOptions,
        setInitiative,
        channel,
        channelOptions,
        setChannel,
    } = useCommunication(from);

    if (!isShown) return null;

    return (
        <div className="grid grid-cols-2 gap-2">
            <div className="flex min-w-0 flex-col gap-1.5">
                <Label asChild>
                    <span>Инициатива</span>
                </Label>
                <MicroSegmented
                    ariaLabel="Инициатива"
                    options={initiativeOptions}
                    value={initiative}
                    onChange={setInitiative}
                    stretch
                    className="h-9 [&>button]:px-1"
                />
            </div>
            <SelectField
                id={`${from}-communication`}
                label="Средство"
                options={channelOptions}
                value={channel}
                onChange={setChannel}
                className="min-w-0 *:data-[slot=select-trigger]:w-full [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:truncate"
            />
        </div>
    );
};

export default Communication;
