'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/modules/app';
import { selectMainRow } from '@/modules/entities/row-set';
import {
    flowLockedSteps,
    resolveFlowSteps,
    useFlowFrameControl,
    useFlowFrameState,
    useFlowSurface,
    useKonstructorNavigation,
    type FlowRoute,
} from '@/modules/shared/lib/routing';
import { goToFlowStep, type FlowStepGuard } from '../lib/flow-step-go.util';

const NO_LOCKS: readonly FlowRoute[] = [];

export interface UseFlowNavParams {
    /**
     * Перед переходом по степперу: поверхность сохраняет своё или выполняет
     * «Далее» экрана. false — остаться на шаге.
     */
    onStep?: FlowStepGuard;
}

/**
 * Степпер шагов: состояния по адресу, переход по клику (goToFlowStep).
 * Закрытые шаги — из рамки (поверхность и занятый экран): пока счёт
 * выставляется, шаги закрыты.
 */
export const useFlowNav = ({ onStep }: UseFlowNavParams = {}) => {
    const pathname = usePathname();
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const nav = useKonstructorNavigation();
    const surface = useFlowSurface();
    const frame = useFlowFrameState();
    const control = useFlowFrameControl();
    const busy = frame?.busy ?? false;
    const surfaceLocks = frame?.lockedSteps ?? NO_LOCKS;
    const locked = useMemo(
        () => flowLockedSteps(surface.steps, surfaceLocks, busy),
        [surface, surfaceLocks, busy],
    );

    const steps = useMemo(
        () => resolveFlowSteps(pathname, hasMainRow, surface, locked),
        [pathname, hasMainRow, surface, locked],
    );

    const runNext = async (): Promise<boolean> => {
        const action = control?.nextRef.current;
        return action ? await action() : true;
    };

    return {
        steps,
        // Комплект выбран — шаги красятся его цветом (data-complect рамки)
        tone: hasMainRow ? ('complect' as const) : ('primary' as const),
        select: (code: string) =>
            void goToFlowStep({ route: code as FlowRoute, busy, locked, onStep, runNext, navigate: nav.to }),
    };
};
