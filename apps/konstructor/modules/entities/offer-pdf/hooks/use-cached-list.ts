'use client';

import { useEffect, useState } from 'react';
import { readOfferPdfError } from '../lib/api/offer-pdf.api';

export interface CachedListState<T> {
    items: T[];
    loading: boolean;
    error: string | null;
}

/** Один и тот же пустой список: потребители не пересчитываются на каждый рендер */
const NO_ITEMS: never[] = [];

/**
 * Список из кэша вкладки; `enabled: false` — список не нужен, в сеть не ходим.
 * `loading` выводится из состояния: между «включили» и «пришло» нет кадра с
 * пустым списком без загрузки. `load` — функция из модуля: новая на каждый
 * рендер перезапускала бы загрузку.
 */
export const useCachedList = <T>(enabled: boolean, load: () => Promise<T[]>): CachedListState<T> => {
    const [items, setItems] = useState<T[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!enabled) return;
        let alive = true;
        // повторное включение после неудачи пробует снова
        setError(null);
        load()
            .then(list => alive && setItems(list))
            .catch(async reason => {
                const message = await readOfferPdfError(reason);
                if (alive) setError(message);
            });
        return () => {
            alive = false;
        };
    }, [enabled, load]);

    return {
        items: items ?? NO_ITEMS,
        loading: enabled && items === null && error === null,
        error,
    };
};
