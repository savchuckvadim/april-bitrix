'use client';

import { Fragment } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import type { Tone } from '../lib/tones';
import { StepNavMarker } from './StepNavMarker';
import { STEP_BUTTON_CLASS, stepButtonName } from './step-nav.util';
import type {
    StepNavItem,
    StepNavMarkerVariant,
    StepNavSize,
} from './step-nav.types';

export interface StepNavProps {
    steps: StepNavItem[];
    onSelect?: (code: string) => void;
    /** Цвет текущего и пройденных шагов. */
    tone?: Tone;
    ariaLabel?: string;
    /** Шаги на всю ширину контейнера: первый у левого края, последний у правого. */
    stretch?: boolean;
    /** compact — тесная встройка (вкладка карточки CRM): мельче кружки и шрифт. */
    size?: StepNavSize;
    /**
     * dot — точки вместо кружков с номером: строка шагов ещё ниже, цифры в ней
     * не мельчат. Текущий шаг — крупная точка в цвет тона, пройденный —
     * закрашенная, будущий — пустая с обводкой, закрытый — приглушённая.
     * Номер и название шага («Шаг 2: Комплект») уходят в `aria-label` и `title`
     * кнопки: на узком экране подпись остаётся только у текущего шага, и
     * цифры на её месте здесь нет.
     */
    marker?: StepNavMarkerVariant;
    className?: string;
}

/**
 * Навигация по шагам мастера: номер, подпись, пройденные — с галкой.
 *
 * {@link StepChoiceBar} выбирает значение, здесь шаги ведут с экрана на
 * экран: каждый шаг — кнопка, текущий помечен `aria-current="step"`.
 * Маршрутов компонент не знает — переход делает вызывающий в `onSelect`.
 * На узком экране подпись остаётся только у текущего шага.
 */
export const StepNav = ({
    steps,
    onSelect,
    tone = 'primary',
    ariaLabel = 'Шаги',
    stretch = false,
    size = 'default',
    marker = 'number',
    className,
}: StepNavProps) => (
    <nav aria-label={ariaLabel} className={cn('min-w-0', className)}>
        <ol className="flex items-center gap-1">
            {steps.map((step, index) => (
                <Fragment key={step.code}>
                    {index > 0 ? (
                        <li
                            aria-hidden
                            className={cn(
                                'h-px',
                                stretch
                                    ? 'min-w-4 flex-1'
                                    : 'w-4 shrink-0 sm:w-6',
                                step.state === 'upcoming'
                                    ? 'bg-border'
                                    : 'bg-foreground/30',
                            )}
                        />
                    ) : null}
                    <li className="min-w-0">
                        <button
                            type="button"
                            disabled={step.disabled}
                            aria-current={
                                step.state === 'current' ? 'step' : undefined
                            }
                            // точка без цифры: на узком экране подпись шага скрыта,
                            // имя с номером («Шаг 2: Комплект») и подсказку мыши
                            // даёт сама кнопка
                            aria-label={
                                marker === 'dot'
                                    ? stepButtonName(index + 1, step.label)
                                    : undefined
                            }
                            title={
                                marker === 'dot'
                                    ? stepButtonName(index + 1, step.label)
                                    : undefined
                            }
                            onClick={() => onSelect?.(step.code)}
                            className={cn(
                                'flex cursor-pointer items-center rounded-full transition-colors',
                                STEP_BUTTON_CLASS[marker][size],
                                'hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent',
                                step.state === 'current'
                                    ? 'font-semibold text-foreground'
                                    : 'text-muted-foreground',
                            )}
                        >
                            <StepNavMarker
                                step={step}
                                number={index + 1}
                                tone={tone}
                                size={size}
                                variant={marker}
                            />
                            <span
                                className={cn(
                                    'truncate',
                                    step.state !== 'current' &&
                                        'hidden md:inline',
                                )}
                            >
                                {step.label}
                            </span>
                        </button>
                    </li>
                </Fragment>
            ))}
        </ol>
    </nav>
);
