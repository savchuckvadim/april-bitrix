'use client';

import { shallowEqual } from 'react-redux';
import { canStartExpressInvoice, ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { appActions } from '../../model/AppSlice';
import { selectExpressStartInput } from '../../model/express.selectors';
import { useAppDispatch, useAppSelector } from './redux';

type ExpressRoute = ROUTE_KONSTRUCTOR.EXPRESS_PARAMS | ROUTE_KONSTRUCTOR.EXPRESS_INVOICE;

/**
 * Начать экспресс-счёт: можно ли (canStartExpressInvoice — в сделке без
 * сохранённой сборки или в компании без сделки) и сам старт — флаг в сторе и
 * переход на шаг экспресса. Без запросов: только состояние стора.
 */
export const useExpressInvoiceStart = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const input = useAppSelector(selectExpressStartInput, shallowEqual);

    return {
        canStart: canStartExpressInvoice(input),
        start: (route: ExpressRoute) => {
            dispatch(appActions.expressInvoiceStarted());
            nav.to(route);
        },
    };
};
