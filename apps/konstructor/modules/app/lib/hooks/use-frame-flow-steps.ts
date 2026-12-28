'use client';

import { useMemo } from 'react';
import { useBuildErrorGate } from '@/modules/features/build-errors';
import { useDealFlowSteps } from '@/modules/features/deal-send';

/**
 * Закрытые шаги фрейма сделки. Без сделки степпер не ведёт на «Документ» (её
 * создаёт кнопка на «Ценах»), а «Далее» такого замка не знает. Ошибки в составе
 * при строгости «не пропускать» закрывают шаги впереди и степперу, и «Далее».
 */
export const useFrameFlowSteps = () => {
    const deal = useDealFlowSteps();
    const gate = useBuildErrorGate();

    const lockedSteps = useMemo(
        () => (gate.lockedSteps.length ? [...deal.lockedSteps, ...gate.lockedSteps] : deal.lockedSteps),
        [deal.lockedSteps, gate.lockedSteps],
    );

    return {
        lockedSteps,
        nextLockedSteps: gate.lockedSteps,
        nextLockReason: gate.reason,
        onStep: deal.onStep,
    };
};
