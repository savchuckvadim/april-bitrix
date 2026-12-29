import { FC } from 'react';
import { TONE_BORDER, TONE_SOLID, type Tone } from '@workspace/april-ui/tones';
import { cn } from '@workspace/ui/lib/utils';

export interface ResultChipProps {
    name: string;
    tone: Tone;
    isDone: boolean;
    /** Тип самой задачи: отметка стоит сама и нажатием не меняется. */
    isLocked: boolean;
    onToggle: () => void;
}

// Толщина рамки и шрифта у всех состояний одна: чип не меняет размер.
const CHIP =
    'relative inline-flex h-7 max-w-full items-center border px-2.5 text-xs font-medium';

/** «+1» висит на углу и места в ряду не занимает. */
const DONE_MARK =
    'absolute -top-1.5 -right-1.5 rounded-full bg-success px-1 text-[0.625rem] leading-4 font-semibold text-success-foreground';

/** Тип события в результатах: отмеченный залит своим цветом. */
export const ResultChip: FC<ResultChipProps> = ({
    name,
    tone,
    isDone,
    isLocked,
    onToggle,
}) => {
    const doneClass = cn('border-transparent', TONE_SOLID[tone]);
    const content = (
        <>
            <span className="truncate">{name}</span>
            {isDone && (
                <span aria-hidden className={DONE_MARK}>
                    +1
                </span>
            )}
        </>
    );

    if (isLocked) {
        const hint = isDone
            ? 'событие задачи, уже отмечено'
            : 'событие задачи, не состоялось';
        return (
            <span
                title={hint}
                className={cn(
                    CHIP,
                    'rounded-md',
                    isDone
                        ? doneClass
                        : 'border-dashed border-border text-muted-foreground',
                )}
            >
                {content}
                <span className="sr-only">, {hint}</span>
            </span>
        );
    }

    return (
        <button
            type="button"
            aria-pressed={isDone}
            onClick={onToggle}
            className={cn(
                CHIP,
                'cursor-pointer rounded-full outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                isDone
                    ? doneClass
                    : cn(
                          'bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
                          TONE_BORDER[tone],
                      ),
            )}
        >
            {content}
        </button>
    );
};
