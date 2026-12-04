'use client';

import { useCallback, useState } from 'react';
import { toggleOpenKey } from '../lib/call-open-keys';

/**
 * Какие разделы раскрыты: сначала — `initial`, дальше нажатием на
 * заголовок. Раскрытых может быть несколько сразу.
 */
export function useOpenKeys(initial: readonly string[] = []) {
    const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(initial));
    const toggle = useCallback(
        (key: string) => setOpen(previous => toggleOpenKey(previous, key)),
        [],
    );
    const isOpen = useCallback((key: string) => open.has(key), [open]);
    return { isOpen, toggle };
}
