'use client';

import { useEffect, useRef, useState } from 'react';

/** Сколько подсказка держится открытой сама, без курсора. */
const AUTO_CLOSE_MS = 8000;

/**
 * Подсказка открывается сама, когда у неё появляется новый текст (и при
 * показе блока с текстом), и закрывается через AUTO_CLOSE_MS, кликом мимо или
 * Escape. Дальше работает как обычная: по наведению и фокусу.
 */
export const useAutoHint = (message: string | null) => {
    const [autoOpen, setAutoOpen] = useState(false);
    const [hoverOpen, setHoverOpen] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!message) {
            setAutoOpen(false);
            return;
        }
        setAutoOpen(true);
        timer.current = setTimeout(() => setAutoOpen(false), AUTO_CLOSE_MS);
        return () => {
            if (timer.current) clearTimeout(timer.current);
        };
    }, [message]);

    const onOpenChange = (next: boolean) => {
        setHoverOpen(next);
        if (!next) setAutoOpen(false);
    };

    return { open: Boolean(message) && (autoOpen || hoverOpen), onOpenChange };
};
