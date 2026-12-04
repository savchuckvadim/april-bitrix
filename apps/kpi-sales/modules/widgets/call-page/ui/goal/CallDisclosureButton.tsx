'use client';

import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

interface CallDisclosureButtonProps {
    open: boolean;
    onToggle: () => void;
    /** id раскрываемого содержимого; оно есть на странице только раскрытым. */
    controlsId: string;
    /** Заголовок раздела и плашки рядом с ним. */
    children: ReactNode;
}

/**
 * Заголовок сворачиваемого раздела (уровень цели, группа пунктов): нажатие
 * раскрывает и сворачивает. Заголовок переносится на узком экране.
 */
export const CallDisclosureButton = ({
    open,
    onToggle,
    controlsId,
    children,
}: CallDisclosureButtonProps) => (
    <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? controlsId : undefined}
        onClick={onToggle}
        className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md py-1 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
        <ChevronRight
            aria-hidden
            className={
                open
                    ? 'size-4 shrink-0 rotate-90 text-muted-foreground transition-transform motion-reduce:transition-none'
                    : 'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none'
            }
        />
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            {children}
        </span>
    </button>
);
