'use client';

import { useEffect, useState } from 'react';

/**
 * Ожидание затянулось: `active` держится дольше `afterMs` подряд. Снялось —
 * отсчёт сначала. Нужен подсказкам «ещё считается — можно сузить период»
 * внутри блоков: пока ждать недолго, подсказка не отвлекает.
 */
export function useLongWait(active: boolean, afterMs: number): boolean {
    const [elapsed, setElapsed] = useState(false);

    useEffect(() => {
        if (!active) {
            setElapsed(false);
            return;
        }
        const timer = setTimeout(() => setElapsed(true), afterMs);
        return () => clearTimeout(timer);
    }, [active, afterMs]);

    return active && elapsed;
}
