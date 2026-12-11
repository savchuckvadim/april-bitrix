'use client';

import { useEffect } from 'react';
import { scheduleFlowShowcasePreload } from '../flow-showcase-preload';

/**
 * Загрузить картинки витрины отправки в простое браузера.
 * `enabled` — когда можно начинать: после инициализации приложения, чтобы
 * не отнимать сеть у его собственной загрузки.
 */
export const useFlowShowcasePreload = (enabled: boolean): void => {
    useEffect(() => {
        if (!enabled) return;
        return scheduleFlowShowcasePreload();
    }, [enabled]);
};
