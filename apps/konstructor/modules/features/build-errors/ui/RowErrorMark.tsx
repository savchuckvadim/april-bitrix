'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@workspace/ui/components/tooltip';
import { AlertRadar } from '@/modules/shared/ui';
import { useRowErrors } from '../hooks/use-row-errors';

export interface RowErrorMarkProps {
    rowKey: string;
}

/** Точка-локатор у товара с ошибкой в составе: стоит рядом с «Наполнением», где её исправляют. */
export const RowErrorMark = ({ rowKey }: RowErrorMarkProps) => {
    const messages = useRowErrors(rowKey);
    if (!messages.length) return null;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span
                    tabIndex={0}
                    role="img"
                    aria-label={`Ошибка в составе. ${messages.join('. ')}`}
                    className="inline-flex cursor-help p-1.5 text-destructive"
                >
                    <AlertRadar />
                </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="flex max-w-80 flex-col gap-1">
                {messages.map(message => (
                    <span key={message}>{message}</span>
                ))}
            </TooltipContent>
        </Tooltip>
    );
};
