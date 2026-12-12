'use client';

import { AlertTriangle, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@workspace/ui/lib/utils';

interface NoteTextProps {
    /** error — красным (что-то не получилось), info — приглушённо (пояснение). */
    kind?: 'error' | 'info' | 'warning';
    children: ReactNode;
    className?: string;
}

const KIND_CLASS: Readonly<Record<NonNullable<NoteTextProps['kind']>, string>> = {
    error: 'text-destructive',
    warning: 'text-warning',
    info: 'text-muted-foreground',
};

/** Строка-пояснение или ошибка под действием, со значком. */
export const NoteText = ({ kind = 'info', children, className }: NoteTextProps) => {
    const Icon = kind === 'info' ? Info : AlertTriangle;
    return (
        <p
            role={kind === 'error' ? 'alert' : undefined}
            className={cn('flex items-start gap-1.5 text-xs', KIND_CLASS[kind], className)}
        >
            <Icon className="mt-0.5 size-3.5 shrink-0" />
            <span>{children}</span>
        </p>
    );
};
