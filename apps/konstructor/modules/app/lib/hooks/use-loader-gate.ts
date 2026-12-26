'use client';

import { useEffect, useState } from 'react';
import { isLoaderReleased, LOADER_HOLD_AFTER_READY_MS } from '../loader-gate/loader-gate.util';
import { bootLoaderRelease } from '../loader-gate/loader-release';
import { useSmallFrameAlign } from './use-small-frame-align';

/**
 * Когда гасить экран загрузки. Приложение готово — гасим; во вкладке карточки
 * идущее выравнивание придерживает его не дольше `LOADER_HOLD_AFTER_READY_MS`
 * после готовности (решение — `isLoaderReleased`). О снятии узнаёт замер
 * первой загрузки (`bootLoaderRelease`).
 */
export const useLoaderGate = (isAppReady: boolean): boolean => {
    const { isAligningOnEntry } = useSmallFrameAlign();
    const [isHoldExpired, setHoldExpired] = useState(false);

    useEffect(() => {
        if (!isAppReady || isHoldExpired) return;
        const timer = setTimeout(() => setHoldExpired(true), LOADER_HOLD_AFTER_READY_MS);
        return () => clearTimeout(timer);
    }, [isAppReady, isHoldExpired]);

    const isReleased = isLoaderReleased({
        isAppReady,
        isAligning: isAligningOnEntry,
        isHoldExpired,
    });

    useEffect(() => {
        if (isReleased) bootLoaderRelease.release();
    }, [isReleased]);

    return isReleased;
};
