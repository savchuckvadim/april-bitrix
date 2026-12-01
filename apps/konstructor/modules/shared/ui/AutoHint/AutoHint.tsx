'use client';

import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@workspace/ui/components/tooltip';
import { cn } from '@workspace/ui/lib/utils';
import { useAutoHint } from './hooks/use-auto-hint';

export interface AutoHintProps {
    /** Что сказать менеджеру; null — блок без подсказки. Новый текст открывает подсказку сам. */
    message: string | null;
    side?: 'top' | 'right' | 'bottom' | 'left';
    className?: string;
    children: ReactNode;
}

/**
 * Подсказка, которая показывается сама: предупреждение видно у того места, к
 * которому относится, без наведения. Через несколько секунд или кликом мимо
 * закрывается и дальше открывается по наведению. Подчёркивание пунктиром
 * говорит, что у текста есть подсказка.
 */
export const AutoHint = ({ message, side = 'left', className, children }: AutoHintProps) => {
    const hint = useAutoHint(message);
    if (!message) return children;

    return (
        <Tooltip open={hint.open} onOpenChange={hint.onOpenChange}>
            <TooltipTrigger asChild>
                <span
                    tabIndex={0}
                    className={cn('cursor-help underline decoration-dotted underline-offset-2', className)}
                >
                    {children}
                </span>
            </TooltipTrigger>
            <TooltipContent side={side} className="max-w-80">
                {message}
            </TooltipContent>
        </Tooltip>
    );
};
