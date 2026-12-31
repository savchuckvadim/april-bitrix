'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    selectHasNextPeriodBuild,
    selectIsCurrentPeriod,
    selectIsRunningComplect,
    setServicePeriod,
} from '@/modules/entities/service-offer';
import { CURRENT_PERIOD_ASK, NEXT_PERIOD_REPLACES, type CurrentPeriodAction } from '../lib/current-period-ask.const';

/**
 * Вопрос перед действием в текущем периоде отдела сервиса: документ, сохранение
 * сделки и открытие варианта касаются комплекта, с которым клиент уже работает. Вне
 * текущего периода действие выполняется сразу. Окно рисует CurrentPeriodDialog.
 */
export const useCurrentPeriodGuard = (kind: CurrentPeriodAction) => {
    const dispatch = useAppDispatch();
    const isAsked = useAppSelector(kind === 'document' ? selectIsCurrentPeriod : selectIsRunningComplect);
    const hasNextPeriodBuild = useAppSelector(selectHasNextPeriodBuild);
    const [pending, setPending] = useState<(() => void) | null>(null);
    const close = () => setPending(null);

    return {
        /** Выполнить действие; в текущем периоде — после ответа менеджера */
        run: (action: () => void) => (isAsked ? setPending(() => action) : action()),
        dialog: {
            open: pending !== null,
            ask: CURRENT_PERIOD_ASK[kind],
            /** Что станет со сборкой на экране, если перейти в следующий период */
            nextPeriodNote: hasNextPeriodBuild ? NEXT_PERIOD_REPLACES : null,
            onConfirm: () => {
                close();
                pending?.();
            },
            onNextPeriod: () => {
                close();
                void dispatch(setServicePeriod('smart'));
            },
            onCancel: close,
        },
    };
};

export type CurrentPeriodDialogState = ReturnType<typeof useCurrentPeriodGuard>['dialog'];
