'use client';

import { useEffect } from 'react';
import { fullFlowEntryAction } from '../full-flow-entry.util';
import { useAppDispatch, useAppSelector } from './redux';

/**
 * Вход в полный поток («К полной сборке», «Создать», «К сборке» из вкладки)
 * заканчивает экспресс-счёт: строка в памяти дальше живёт как сборка сделки.
 */
export const useFullFlowEntry = () => {
    const dispatch = useAppDispatch();
    const isExpressActive = useAppSelector(state => state.app.expressInvoice);
    useEffect(() => {
        const action = fullFlowEntryAction(isExpressActive);
        if (action) dispatch(action);
    }, [dispatch, isExpressActive]);
};
