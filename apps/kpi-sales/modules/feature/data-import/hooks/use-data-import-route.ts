'use client';

import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
    dataImportRouteQuery,
    parseDataImportRoute,
    type DataImportRoute,
    type DataImportStep,
} from '@/modules/entities/data-import';

export interface DataImportRouteResult {
    route: DataImportRoute;
    openList: () => void;
    openNew: () => void;
    /** Без шага — его выберут по состоянию загрузки. */
    openImport: (importId: string, step?: DataImportStep) => void;
    /** Смена шага открытой загрузки — без новой записи в истории. */
    setStep: (step: DataImportStep) => void;
}

/**
 * Экран раздела — в адресе (`?new=1`, `?import=<номер>&step=…`): после
 * обновления страницы человек остаётся там же. Между экранами — push
 * (работает «назад» браузера), между шагами — replace. Без прокрутки.
 */
export const useDataImportRoute = (): DataImportRouteResult => {
    const router = useRouter();
    const pathname = usePathname();
    const search = useSearchParams().toString();
    const route = useMemo(() => parseDataImportRoute(new URLSearchParams(search)), [search]);

    const navigate = useCallback(
        (next: DataImportRoute, mode: 'push' | 'replace') => {
            const query = dataImportRouteQuery(search, next);
            router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
        },
        [search, pathname, router],
    );

    const openList = useCallback(() => navigate({ screen: 'list' }, 'push'), [navigate]);
    const openNew = useCallback(() => navigate({ screen: 'new' }, 'push'), [navigate]);
    const openImport = useCallback(
        (importId: string, step?: DataImportStep) =>
            navigate({ screen: 'current', importId, step: step ?? null }, 'push'),
        [navigate],
    );
    const importId = route.screen === 'current' ? route.importId : null;
    const setStep = useCallback(
        (step: DataImportStep) => {
            if (importId) navigate({ screen: 'current', importId, step }, 'replace');
        },
        [importId, navigate],
    );

    return { route, openList, openNew, openImport, setStep };
};
