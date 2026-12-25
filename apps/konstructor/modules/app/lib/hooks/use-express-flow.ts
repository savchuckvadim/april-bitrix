'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { shallowEqual } from 'react-redux';
import { selectMainRow } from '@/modules/entities/row-set';
import type { FlowStepScreen } from '@/modules/processes/konstructor';
import {
    EXPRESS_INVOICE_SURFACE,
    expressEntry,
    expressEntryStep,
    expressLockedSteps,
    findCurrentFlowRoute,
    isExpressApplyStep,
    ROUTE_KONSTRUCTOR,
    useKonstructorNavigation,
    type FlowRoute,
} from '@/modules/shared/lib/routing';
import { appActions } from '../../model/AppSlice';
import { selectExpressStartInput } from '../../model/express.selectors';
import { useAppDispatch, useAppSelector } from './redux';

/**
 * Экспресс-счёт: вход на /express/* и его степпер. Решение входа снимается
 * один раз (expressEntry → expressEntryStep): экспресс начат — экраны открыты;
 * адрес открыт без плитки, а сборки у сделки нет — экспресс начинается;
 * сделки нет, сборка у сделки есть или о ней ничего не известно до конца
 * чтений — ждём со скелетоном или уводим на «Цены» / старт. Экраны рисуются
 * только при начатом экспрессе: базовая сборка формы читает флаг. Клик по
 * «Счёт» со страницы параметров сначала применяет их, как «Далее: Счёт».
 */
export const useExpressFlow = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const pathname = usePathname();
    const input = useAppSelector(selectExpressStartInput, shallowEqual);
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    // после выданного счёта флаг снят: экран итога на /express/invoice уводить нельзя
    const [isDecided, setIsDecided] = useState(false);
    const entry = expressEntry({ ...input, hasMainRow });
    const step = expressEntryStep(isDecided, entry);

    useEffect(() => {
        if (step === 'none') return;
        if (step === 'decide') setIsDecided(true);
        else if (step === 'start') dispatch(appActions.expressInvoiceStarted());
        else nav.replace(step);
    }, [step, dispatch, nav]);

    const current = findCurrentFlowRoute(pathname, EXPRESS_INVOICE_SURFACE);
    const lockedSteps = expressLockedSteps(input);

    return {
        isAllowed: isDecided || entry === 'stay',
        // каркас того шага, на который пришли: пока решение ждёт или уводит
        skeleton: current === ROUTE_KONSTRUCTOR.EXPRESS_INVOICE ? ('invoice' as const) : ('params' as const),
        lockedSteps,
        onStep: (route: FlowRoute, screen: FlowStepScreen) =>
            isExpressApplyStep(current, route) ? screen.runNext() : true,
    };
};
