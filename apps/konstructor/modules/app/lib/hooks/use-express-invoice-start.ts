'use client';

import { shallowEqual } from 'react-redux';
import { canStartExpressInvoice, ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { appActions } from '../../model/AppSlice';
import { selectExpressStartInput } from '../../model/express.selectors';
import { useAppDispatch, useAppSelector } from './redux';

/**
 * Начать экспресс-счёт: можно ли (canStartExpressInvoice — в сделке без
 * сохранённой сборки или в компании, где сделки точно нет) и сам старт. Без
 * запросов: только состояние стора.
 *  - `start` (плитка на старте) ставит флаг и ведёт на шаг экспресса;
 *  - `toInvoice` («Сразу к счёту» в полном потоке) только ведёт на счёт: флаг
 *    ставит вход на /express/invoice (expressEntry → start), поэтому в полном
 *    потоке он не появляется.
 */
export const useExpressInvoiceStart = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const input = useAppSelector(selectExpressStartInput, shallowEqual);

    return {
        canStart: canStartExpressInvoice(input),
        start: (route: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS | ROUTE_KONSTRUCTOR.EXPRESS_INVOICE) => {
            dispatch(appActions.expressInvoiceStarted());
            nav.to(route);
        },
        toInvoice: () => nav.to(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE),
    };
};
