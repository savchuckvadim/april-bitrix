'use client';

import { useEffect } from 'react';

export const usePace = () => {
    useEffect(() => {
        const loadPace = async () => {
            if (typeof window === 'undefined') return;

            await import('pace-js'); // ⬅️ динамически, только на клиенте
        };

        loadPace();
    }, []);
};
