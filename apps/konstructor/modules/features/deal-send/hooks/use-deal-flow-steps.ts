'use client';

import { usePathname } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    findCurrentFlowRoute,
    ROUTE_KONSTRUCTOR,
    useFlowSurface,
    type FlowRoute,
} from '@/modules/shared/lib/routing';
import { saveDealIfChanged } from '../model/deal-send-thunk';

const NO_LOCKS: readonly FlowRoute[] = [];
const WITHOUT_DEAL: readonly FlowRoute[] = [ROUTE_KONSTRUCTOR.DOCUMENT];

/**
 * Сделка в степпере: «Документ» закрыт, пока сделки нет (её создаёт кнопка на
 * «Ценах»), а переход на него сохраняет изменившуюся сборку, как «Далее: Документ».
 */
export const useDealFlowSteps = () => {
    const dispatch = useAppDispatch();
    const surface = useFlowSurface();
    const current = findCurrentFlowRoute(usePathname(), surface);
    const hasDeal = useAppSelector(state => Boolean(state.app.dealId));

    return {
        lockedSteps: hasDeal ? NO_LOCKS : WITHOUT_DEAL,
        onStep: (route: FlowRoute) => {
            if (route === ROUTE_KONSTRUCTOR.DOCUMENT && current !== route) dispatch(saveDealIfChanged());
        },
    };
};
