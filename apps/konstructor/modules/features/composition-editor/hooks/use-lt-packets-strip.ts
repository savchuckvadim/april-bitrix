'use client';

import { useMemo } from 'react';
import { useAutoHint } from '@/modules/shared/ui';
import { describeLtPacketsStrip, type LtPacketLine } from '../lib/lt-packet-line.util';

/**
 * Плашка пакетов LT: текст одной строкой и подсказка с полным списком.
 * Подсказка открывается наведением и фокусом, пока на плашке есть текст;
 * когда у пакета целиком появилась проблема (бесплатная часть без пакета
 * своего веса), — сама, как AutoHint, и через несколько секунд закрывается.
 */
export const useLtPacketsStrip = (lines: LtPacketLine[]) => {
    const view = useMemo(() => describeLtPacketsStrip(lines), [lines]);
    const hasText = view.items.length > 0;
    const hint = useAutoHint(view.hint, hasText);

    return { view, hasText, open: hint.open, onOpenChange: hint.onOpenChange };
};
