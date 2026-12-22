'use client';

import { formatDataAsOf } from '../lib/data-as-of.util';

interface DigestDataAsOfProps {
    dataAsOf?: string | null;
    generatedAt?: string;
    /** Открыт сегодняшний день — только у него подпись уместна. */
    isToday: boolean;
}

/** Подпись под шапкой: цифры взяты из готовой копии дня и обновляются сами. */
export const DigestDataAsOf = ({ dataAsOf, generatedAt, isToday }: DigestDataAsOfProps) => {
    const text = formatDataAsOf(dataAsOf, generatedAt, isToday);
    if (!text) return null;
    return <p className="text-xs text-muted-foreground">{text}</p>;
};
