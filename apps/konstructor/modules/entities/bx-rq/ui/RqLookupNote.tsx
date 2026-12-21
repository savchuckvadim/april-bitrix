'use client';

import { cn } from '@workspace/ui/lib/utils';

export type RqLookupNoteTone = 'error' | 'warning' | 'ok' | 'info';

const TONE_CLASS: Record<RqLookupNoteTone, string> = {
    error: 'text-destructive',
    warning: 'text-warning',
    ok: 'text-success',
    info: 'text-muted-foreground',
};

export interface RqLookupNoteProps {
    tone: RqLookupNoteTone;
    children: string;
}

/** Одна строка под кнопкой поиска: результат, предупреждение или причина отказа. */
export const RqLookupNote = ({ tone, children }: RqLookupNoteProps) => (
    <p role={tone === 'error' ? 'alert' : undefined} className={cn('text-sm', TONE_CLASS[tone])}>
        {children}
    </p>
);
