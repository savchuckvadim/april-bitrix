'use client';

import { useEffect } from 'react';
import { guideAnchorId } from '../guide-section';

/**
 * Прокрутить к заголовку из адреса (`#local-app/webhook`). Браузер сам не
 * может: когда адрес открыли, раздел ещё не загружен. `ready` — текст уже на
 * странице.
 */
export const useScrollToAnchor = (hash: string, ready: boolean): void => {
    useEffect(() => {
        const id = guideAnchorId(hash);
        if (!ready || !id) return;
        const frame = requestAnimationFrame(() =>
            document.getElementById(id)?.scrollIntoView({ block: 'start' }),
        );
        return () => cancelAnimationFrame(frame);
    }, [hash, ready]);
};
