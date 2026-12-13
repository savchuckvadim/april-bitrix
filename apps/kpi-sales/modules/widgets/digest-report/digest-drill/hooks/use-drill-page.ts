'use client';

import { useCallback, useState } from 'react';
import { clampPage, pageCountOf } from '../lib/drill-list.util';

/**
 * Текущая страница списка: при смене поиска или разбивки (resetKey) —
 * снова первая; список сократился — последняя доступная.
 */
export const useDrillPage = (resetKey: string, total: number) => {
    const [state, setState] = useState({ key: resetKey, page: 1 });
    const page = clampPage(state.key === resetKey ? state.page : 1, total);

    const setPage = useCallback(
        (next: number) => setState({ key: resetKey, page: next }),
        [resetKey],
    );

    return { page, setPage, pageCount: pageCountOf(total) };
};
