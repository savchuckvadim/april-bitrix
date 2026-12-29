'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { EVENT_ROUTE_PATH } from '../lib/event-routes';

/**
 * Стоит над страницами и переводит шаг процесса из стора
 * (`event.currentPage`) в адрес Next.js. Сам ничего не рисует.
 */
export const EventRouter = () => {
    const router = useRouter();
    const pathname = usePathname();
    const currentPage = useAppSelector(state => state.event.currentPage);

    useEffect(() => {
        const target = EVENT_ROUTE_PATH[currentPage];
        if (target && pathname !== target) {
            router.push(target);
        }
    }, [currentPage, pathname, router]);

    return null;
};

export default EventRouter;
