'use client';

import { ProspectScaleBar } from '@workspace/april-ui/entity';
import { Popover, PopoverContent, PopoverTrigger } from '@workspace/ui/components/popover';
import type { ClientStripProps } from './ClientStrip';

type Prospect = NonNullable<ClientStripProps['prospect']>;

/**
 * Прогноз в тонкой шапке: маленький чип с текущим значением (цветная точка и
 * подпись). По нажатию шкала открывается всплывающим слоем, шапка не растёт.
 */
export const ProspectChip = ({ prospect }: { prospect: Prospect }) => {
    const current = prospect.steps.find(step => step.code === prospect.current);

    return (
        <Popover modal>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    title="Прогноз по компании"
                    className="flex h-6 items-center gap-1.5 rounded-full border px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <span
                        aria-hidden
                        className="size-2 rounded-full bg-muted-foreground"
                        style={current ? { backgroundColor: current.color } : undefined}
                    />
                    {current?.label ?? 'Прогноз'}
                </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-3">
                <ProspectScaleBar {...prospect} block />
            </PopoverContent>
        </Popover>
    );
};
