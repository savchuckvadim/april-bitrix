'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { usePathname } from 'next/navigation';
import { scrollShift } from '../lib/scroll-shift';

/**
 * Держит открытый пункт в видимой части меню: у портала меню длиннее экрана.
 *
 * Прокручивает только само меню. `scrollIntoView` двигал бы и всю страницу —
 * при запуске над ней ещё стоит экран загрузки.
 */
export const useActiveInView = (): RefObject<HTMLElement | null> => {
    const menuRef = useRef<HTMLElement>(null);
    const pathname = usePathname();

    useEffect(() => {
        const menu = menuRef.current;
        const link = menu?.querySelector('[aria-current="page"]');
        if (!menu || !link) return;
        menu.scrollTop += scrollShift(
            menu.getBoundingClientRect(),
            link.getBoundingClientRect(),
        );
    }, [pathname]);

    return menuRef;
};
