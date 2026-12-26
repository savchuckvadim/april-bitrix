'use client';

import { useExpressInvoiceStart } from '@/modules/app/lib/hooks/use-express-invoice-start';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import {
    START_ACTIONS,
    startActionRoute,
    startGridClass,
    visibleStartActions,
    type StartAction,
} from '../lib/start-actions';

/**
 * Старт: плитки входа (без запросов, только состояние стора) и переход по ним.
 * «Счёт» видна, когда экспресс-счёт можно начать: в сделке без сохранённой
 * сборки или в компании без сделки; нажатие начинает его (флаг в сторе).
 */
export const useStartScreen = () => {
    const nav = useKonstructorNavigation();
    const express = useExpressInvoiceStart();
    const actions = visibleStartActions(START_ACTIONS, express.canStart);

    return {
        actions,
        gridClass: startGridClass(actions.length),
        open: (action: StartAction) => {
            const route = startActionRoute(action);
            if (!route) return;
            if (action.express) express.start(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
            else nav.to(route);
        },
    };
};
