'use client';

import { useEffect, useState } from 'react';
import { CONNECTION_NOTICE_DELAY_MS } from '../connection.const';
import type { ConnectionNoticePhase } from '../connection.types';
import { useConnectionPhase } from './use-connection-phase';

/**
 * Что показать в плашке связи; `null` — ничего. Обрыв попадает сюда не
 * сразу, а продержавшись секунду: короткий только мигнул бы на экране.
 */
export const useConnectionNotice = (): ConnectionNoticePhase | null => {
    const phase = useConnectionPhase();
    const [isLongEnough, setIsLongEnough] = useState(false);

    useEffect(() => {
        if (phase !== 'restoring') return;
        const timer = setTimeout(
            () => setIsLongEnough(true),
            CONNECTION_NOTICE_DELAY_MS,
        );
        return () => {
            clearTimeout(timer);
            setIsLongEnough(false);
        };
    }, [phase]);

    if (phase === 'online') return null;
    if (phase === 'restoring' && !isLongEnough) return null;
    return phase;
};
