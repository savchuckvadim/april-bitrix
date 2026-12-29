'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { EVENT_ROUTE_PATH } from '@/modules/processes/event/lib/event-routes';
import { useAppDispatch, useAppSelector } from './redux';
import { useIsClient } from './useIsClient';
import { initial } from '../../model/thunk/AppThunk';

/** Запуск приложения и готовность показать страницу. */
export const useApp = () => {
    const dispatch = useAppDispatch();
    const isClient = useIsClient();
    const pathname = usePathname();
    const { initialized, isLoading, error } = useAppSelector(
        state => state.app,
    );
    const currentPage = useAppSelector(state => state.event.currentPage);

    useEffect(() => {
        if (isClient && !initialized && !isLoading) {
            dispatch(initial());
        }
    }, [isClient, initialized, isLoading, dispatch]);

    const isStarted = isClient && initialized && !isLoading;

    return {
        isStarting: !isStarted,
        error: isStarted ? error : null,
        // Адрес меняется чуть позже шага: до этого под новым шагом мелькнула
        // бы прежняя страница.
        isReady:
            isStarted && !error && EVENT_ROUTE_PATH[currentPage] === pathname,
    };
};
