'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DigestDrillControls } from '../lib/digest-drill.context';
import type { DigestDrillTarget } from '../lib/digest-drill.util';

/**
 * Экран «что за числом» вместо обычного вида дайджеста. Обычный вид при
 * этом не размонтируется (только прячется) — сортировка, вкладки отделов и
 * свёрнутые карточки остаются как были; «назад» возвращает и прокрутку.
 */
export const useDigestDrillState = () => {
    const [target, setTarget] = useState<DigestDrillTarget | null>(null);
    const savedScrollRef = useRef<number | null>(null);

    const openDrill = useCallback((next: DigestDrillTarget) => {
        savedScrollRef.current = window.scrollY;
        setTarget(next);
        window.scrollTo({ top: 0 });
    }, []);

    const closeDrill = useCallback(() => setTarget(null), []);

    // Прокрутка восстанавливается после того, как обычный вид снова показан.
    useEffect(() => {
        if (target !== null || savedScrollRef.current === null) return;
        const top = savedScrollRef.current;
        savedScrollRef.current = null;
        const frame = window.requestAnimationFrame(() => window.scrollTo({ top }));
        return () => window.cancelAnimationFrame(frame);
    }, [target]);

    const controls = useMemo<DigestDrillControls>(() => ({ openDrill }), [openDrill]);

    return { target, controls, closeDrill };
};
