'use client';

import { useEffect } from 'react';
import { fullFlowEntryAction } from '../full-flow-entry.util';
import { useAppDispatch, useAppSelector } from './redux';

/**
 * Полный поток («К полной сборке», «Создать», «К сборке» из вкладки)
 * заканчивает экспресс-счёт: строка в памяти дальше живёт как сборка сделки.
 * Флаг снимается всё время, пока открыт полный поток: «Сразу к счёту» его не
 * ставит (его ставит вход на /express/invoice), и «Далее» или шаг степпера
 * после этой кнопки в полном потоке с флагом не оставят.
 */
export const useFullFlowEntry = () => {
    const dispatch = useAppDispatch();
    const isExpressActive = useAppSelector(state => state.app.expressInvoice);
    useEffect(() => {
        const action = fullFlowEntryAction(isExpressActive);
        if (action) dispatch(action);
    }, [dispatch, isExpressActive]);
};
