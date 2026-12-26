'use client';

import { Check } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import { TONE_BG, TONE_SOLID, TONE_TEXT, type Tone } from '../lib/tones';
import { STEP_DOT_CLASS, stepMarkerKind } from './step-nav.util';
import type {
    StepNavItem,
    StepNavMarkerVariant,
    StepNavSize,
} from './step-nav.types';

export interface StepNavMarkerProps {
    step: StepNavItem;
    /** Номер шага с единицы. */
    number: number;
    tone: Tone;
    size: StepNavSize;
    variant: StepNavMarkerVariant;
}

/**
 * Метка шага слева от подписи: кружок с номером (у пройденного галка) или
 * точка. Точка украшение: состояние шага для читалки несёт сама кнопка
 * (`aria-current`, `disabled`).
 */
export const StepNavMarker = ({
    step,
    number,
    tone,
    size,
    variant,
}: StepNavMarkerProps) => {
    if (variant === 'dot') {
        const kind = stepMarkerKind(step);
        return (
            <span
                aria-hidden
                data-step-marker={kind}
                className="flex size-3 shrink-0 items-center justify-center"
            >
                <span
                    className={cn(
                        'rounded-full',
                        STEP_DOT_CLASS[kind],
                        (kind === 'current' || kind === 'done') && TONE_BG[tone],
                    )}
                />
            </span>
        );
    }

    return (
        <span
            className={cn(
                'flex shrink-0 items-center justify-center rounded-full font-semibold',
                size === 'compact'
                    ? 'size-5 text-[0.625rem] [&>svg]:size-3'
                    : 'size-6 text-xs [&>svg]:size-3.5',
                step.state === 'current' && TONE_SOLID[tone],
                step.state === 'done' && cn('bg-muted', TONE_TEXT[tone]),
                step.state === 'upcoming' && 'border border-border',
            )}
        >
            {step.state === 'done' ? <Check aria-hidden /> : number}
        </span>
    );
};
