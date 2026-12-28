'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { routesToFix } from '../lib/closed-documents.util';
import { selectBuildErrors } from '../model/build-errors.selectors';

/**
 * Строгость «не пропускать» на экране документов. Туда попадают и мимо шагов:
 * вход в сделку, вариант, избранное, — поэтому замка на шаге «Документ» мало.
 */
export const useClosedDocuments = () => {
    const errors = useAppSelector(selectBuildErrors);
    return useMemo(() => {
        const routes = routesToFix(errors);
        return { isClosed: routes.length > 0, routes };
    }, [errors]);
};
