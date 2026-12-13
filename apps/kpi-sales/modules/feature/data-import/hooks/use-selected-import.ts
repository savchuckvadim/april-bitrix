'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DATA_IMPORT_ID_PARAM } from '@/modules/entities/data-import';

export interface SelectedImport {
    importId: string | null;
    select: (importId: string | null) => void;
}

/**
 * Открытая загрузка — в адресе (`?import=<номер>`): после обновления
 * страницы человек остаётся на той же загрузке. Переход без прокрутки.
 */
export const useSelectedImport = (): SelectedImport => {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const importId = params.get(DATA_IMPORT_ID_PARAM) || null;

    const select = useCallback(
        (next: string | null) => {
            const search = new URLSearchParams(params.toString());
            if (next) search.set(DATA_IMPORT_ID_PARAM, next);
            else search.delete(DATA_IMPORT_ID_PARAM);
            const query = search.toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        },
        [params, pathname, router],
    );

    return { importId, select };
};
