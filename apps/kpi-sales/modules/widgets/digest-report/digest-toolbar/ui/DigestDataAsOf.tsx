'use client';

import { formatDataAsOf } from '../lib/data-as-of.util';

interface DigestDataAsOfProps {
    dataAsOf?: string | null;
    generatedAt?: string;
}

/** Подпись под шапкой: цифры взяты из готовой копии дня и обновляются сами. */
export const DigestDataAsOf = ({ dataAsOf, generatedAt }: DigestDataAsOfProps) => {
    const text = formatDataAsOf(dataAsOf, generatedAt);
    if (!text) return null;
    return <p className="text-xs text-muted-foreground">{text}</p>;
};
