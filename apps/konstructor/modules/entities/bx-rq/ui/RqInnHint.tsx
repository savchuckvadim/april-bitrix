'use client';

import { cn } from '@workspace/ui/lib/utils';
import type { RqInnCheck } from '../lib/rq-inn-check.util';

export interface RqInnHintProps {
    check: RqInnCheck | null;
}

const TONE_CLASS: Record<RqInnCheck['tone'], string> = {
    error: 'text-destructive',
    pending: 'text-muted-foreground',
    ok: 'text-success',
};

/** Строка под полем ИНН: сколько цифр введено, сходится ли контрольная сумма. */
export const RqInnHint = ({ check }: RqInnHintProps) =>
    check ? (
        <p role={check.tone === 'error' ? 'alert' : undefined} className={cn('text-sm', TONE_CLASS[check.tone])}>
            {check.text}
        </p>
    ) : null;
