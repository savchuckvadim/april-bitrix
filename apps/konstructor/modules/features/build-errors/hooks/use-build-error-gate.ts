'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { findCurrentFlowRoute, useFlowSurface, type FlowRoute } from '@/modules/shared/lib/routing';
import { stepsLockedByErrors } from '../lib/locked-steps.util';
import { selectBuildErrors } from '../model/build-errors.selectors';

const NO_LOCKS: readonly FlowRoute[] = [];
const LOCK_REASON = 'Исправьте ошибки в составе, чтобы идти дальше';

/**
 * Строгость «не пропускать»: какие шаги впереди закрыты ошибками сборки и что
 * сказать у кнопки «Далее». Ошибок нет или строгость мягче — закрывать нечего.
 */
export const useBuildErrorGate = () => {
    const errors = useAppSelector(selectBuildErrors);
    const surface = useFlowSurface();
    const current = findCurrentFlowRoute(usePathname(), surface);

    const lockedSteps = useMemo(() => {
        const locked = stepsLockedByErrors(errors, current, surface.steps);
        return locked.length ? locked : NO_LOCKS;
    }, [errors, current, surface]);

    return { lockedSteps, reason: lockedSteps.length ? LOCK_REASON : null };
};
