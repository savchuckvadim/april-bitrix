'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/modules/app';
import { selectMainRow } from '@/modules/entities/row-set';
import { resolveFlowSteps, useFlowSurface } from '@/modules/shared/lib/routing';
import type { FlowRoute } from '@/modules/shared/lib/routing';
import { useKonstructorNavigation } from '@/modules/shared/lib/routing';

export interface UseFlowNavParams {
    /** Шаги, закрытые по причине поверхности (во фрейме без сделки — «Документ») */
    lockedSteps?: readonly FlowRoute[];
    /** Перед переходом по степперу: поверхность сохраняет своё, перехода это не держит */
    onStep?: (route: FlowRoute) => void;
}

/** Степпер шагов: состояния по адресу, переход по клику. */
export const useFlowNav = ({ lockedSteps, onStep }: UseFlowNavParams = {}) => {
    const pathname = usePathname();
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const nav = useKonstructorNavigation();
    const surface = useFlowSurface();

    const steps = useMemo(
        () => resolveFlowSteps(pathname, hasMainRow, surface, lockedSteps),
        [pathname, hasMainRow, surface, lockedSteps],
    );

    return {
        steps,
        // Комплект выбран — шаги красятся его цветом (data-complect рамки)
        tone: hasMainRow ? ('complect' as const) : ('primary' as const),
        select: (code: string) => {
            const route = code as FlowRoute;
            onStep?.(route);
            nav.to(route);
        },
    };
};
