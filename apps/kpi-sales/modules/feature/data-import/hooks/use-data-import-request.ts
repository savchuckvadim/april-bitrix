'use client';

import { useEffect, useState } from 'react';
import { dataImportErrorText, type DataImportErrorAction } from '@/modules/entities/data-import';

export interface DataImportRequestResult<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

interface RequestState<T> {
    data: T | null;
    error: string | null;
}

const EMPTY = { data: null, error: null } as const;

/**
 * Одно чтение по запросу: новый запрос (другая загрузка, другое состояние) —
 * прошлый ответ сбрасывается, опоздавший ответ прошлого запроса не кладётся.
 * request = null — читать нечего. Ошибка — текстом для человека.
 */
export const useDataImportRequest = <T>(
    request: (() => Promise<T>) | null,
    action: DataImportErrorAction,
): DataImportRequestResult<T> => {
    const [state, setState] = useState<RequestState<T>>(EMPTY);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setState(EMPTY);
        if (!request) {
            setLoading(false);
            return;
        }
        let alive = true;
        setLoading(true);
        request()
            .then(data => {
                if (alive) setState({ data, error: null });
            })
            .catch((e: unknown) => {
                if (alive) setState({ data: null, error: dataImportErrorText(e, action) });
            })
            .finally(() => {
                if (alive) setLoading(false);
            });
        return () => {
            alive = false;
        };
    }, [request, action]);

    return { ...state, loading };
};
