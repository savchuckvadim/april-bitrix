'use client';
import { useEffect, useState } from 'react';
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
    const startError = isStarted ? error : null;
    // Адрес меняется чуть позже шага: до этого под новым шагом мелькнула
    // бы прежняя страница.
    const isReady =
        isStarted && !error && EVENT_ROUTE_PATH[currentPage] === pathname;

    // Запуск длится до первой показанной страницы, а не до прихода данных:
    // иначе между заставкой и формой мелькал бы пустой экран.
    const [isStarting, setIsStarting] = useState(true);
    if (!isStarted && !isStarting) setIsStarting(true);
    if (isStarting && (isReady || startError)) setIsStarting(false);

    return {
        isClient,
        /** Идёт запуск, первый или повторный: на экране заставка. */
        isStarting,
        isStarted,
        /** Можно показывать страницу текущего шага. */
        isReady,
        error: startError,
    };
};
