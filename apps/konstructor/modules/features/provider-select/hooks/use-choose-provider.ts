'use client';

import { useCallback } from 'react';
import { toast } from 'sonner';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { setCurrentProvider } from '@/modules/entities/provider';

/**
 * Выбор поставщика менеджером: состояние, настройка пользователя и поле
 * сделки. Запись в сделку не прошла — ненавязчивый тост по факту ответа.
 */
export const useChooseProvider = () => {
    const dispatch = useAppDispatch();
    return useCallback(
        (id: string) => {
            void dispatch(setCurrentProvider(id)).then(warning => {
                if (warning) toast.warning(warning);
            });
        },
        [dispatch],
    );
};
