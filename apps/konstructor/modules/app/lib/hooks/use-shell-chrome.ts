'use client';

import { usePathname } from 'next/navigation';
import { resolveShellChrome, type ShellChrome } from '@/modules/shared/lib/routing';
import { useNarrowViewport } from './use-narrow-viewport';
import { useSmallDisplay } from './use-small-display';

/**
 * Что показывать из оболочки на этом экране: шапку и степпер (решение чистое,
 * по адресу, вкладке карточки и ширине окна).
 */
export const useShellChrome = (): ShellChrome => {
    const pathname = usePathname();
    const { isSmall } = useSmallDisplay();
    const narrow = useNarrowViewport();
    return resolveShellChrome(pathname, isSmall, narrow);
};
