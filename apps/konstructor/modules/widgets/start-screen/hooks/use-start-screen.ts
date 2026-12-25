'use client';

import { shallowEqual } from 'react-redux';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { appActions } from '@/modules/app/model/AppSlice';
import { selectExpressStartInput } from '@/modules/app/model/express.selectors';
import { canStartExpressInvoice, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import {
    START_ACTIONS,
    startActionRoute,
    startGridClass,
    visibleStartActions,
    type StartAction,
} from '../lib/start-actions';

/**
 * Старт: плитки входа (без запросов, только состояние стора) и переход по ним.
 * «Счёт» видна, пока у сделки нет сохранённой сборки или экспресс-счёт уже идёт;
 * нажатие начинает экспресс-счёт (флаг в сторе).
 */
export const useStartScreen = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const express = useAppSelector(selectExpressStartInput, shallowEqual);
    const actions = visibleStartActions(START_ACTIONS, canStartExpressInvoice(express));

    return {
        actions,
        gridClass: startGridClass(actions.length),
        open: (action: StartAction) => {
            const route = startActionRoute(action);
            if (!route) return;
            if (action.express) dispatch(appActions.expressInvoiceStarted());
            nav.to(route);
        },
    };
};
