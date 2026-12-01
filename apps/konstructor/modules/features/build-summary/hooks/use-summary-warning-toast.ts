'use client';

import { useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import type { SummaryFact } from '../lib/build-summary.util';

/**
 * Тексты, о которых уже сказали тостом за эту сессию: сводка стоит на каждом
 * шаге и странице документов, и без памяти тост повторялся бы при каждом
 * переходе. Новый текст (другой вес, другой комплект) — новый тост.
 */
const announced = new Set<string>();

/** Тост о проблеме сборки, у которой есть полный текст (`fact.hint`): один раз на текст за сессию. */
export const useSummaryWarningToast = (facts: SummaryFact[]) => {
    const hints = useMemo(
        () => facts.flatMap(fact => (fact.hint ? [{ label: fact.label, hint: fact.hint }] : [])),
        [facts],
    );

    useEffect(() => {
        for (const { label, hint } of hints) {
            if (announced.has(hint)) continue;
            announced.add(hint);
            toast.warning(label, { id: hint, description: hint, duration: 10000 });
        }
    }, [hints]);
};
