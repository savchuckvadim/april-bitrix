'use client';

import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@workspace/ui/components/tooltip';
import { cn } from '@workspace/ui/lib/utils';
import { RequisitesLink } from '../RequisitesLink/RequisitesLink';

export interface BlockedHintProps {
    /** Почему кнопка неактивна; null — кнопка без подсказки. */
    reason: string | null;
    /** Причина снимается в реквизитах: в подсказке ссылка туда. */
    needsRequisites?: boolean;
    /** Раскладка обёртки: по умолчанию кнопка растягивается на всю ширину. */
    className?: string;
    children: ReactNode;
}

/**
 * Неактивная кнопка с подсказкой при наведении: причина и, если она снимается
 * в реквизитах, ссылка туда. До ссылки можно довести курсор: подсказка не
 * закрывается, пока курсор над ней. Неактивная кнопка событий мыши не ловит,
 * поэтому подсказку держит обёртка; на неё же можно перейти с клавиатуры.
 */
export const BlockedHint = ({ reason, needsRequisites = false, className, children }: BlockedHintProps) =>
    reason ? (
        <Tooltip>
            <TooltipTrigger asChild>
                <span tabIndex={0} className={cn('flex flex-col', className)}>
                    {children}
                </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="flex max-w-72 flex-col items-start gap-1">
                <span>{reason}</span>
                {needsRequisites ? (
                    <RequisitesLink className="text-primary-foreground underline" />
                ) : null}
            </TooltipContent>
        </Tooltip>
    ) : (
        children
    );
