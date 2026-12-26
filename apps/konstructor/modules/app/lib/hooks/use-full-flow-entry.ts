'use client';

import { useEffect } from 'react';
import { useStore } from 'react-redux';
import type { RootState } from '../../model/store';
import { fullFlowEntryAction } from '../full-flow-entry.util';
import { useAppDispatch } from './redux';

/**
 * Вход в полный поток («К полной сборке», «Создать», «К сборке» из вкладки)
 * заканчивает экспресс-счёт: строка в памяти дальше живёт как сборка сделки.
 * Только на входе: «Сразу к счёту» на «Параметрах» ставит флаг, ещё стоя в
 * полном потоке, и уводит на экспресс-счёт — флаг не должен сниматься.
 */
export const useFullFlowEntry = () => {
    const dispatch = useAppDispatch();
    const store = useStore<RootState>();
    useEffect(() => {
        const action = fullFlowEntryAction(store.getState().app.expressInvoice);
        if (action) dispatch(action);
    }, [dispatch, store]);
};
