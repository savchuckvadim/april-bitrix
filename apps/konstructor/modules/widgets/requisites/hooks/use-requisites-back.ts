'use client';

import { useKonstructorNavigation } from '@/modules/shared/lib/routing';

/**
 * «Назад» с экрана реквизитов: туда, откуда пришли (договор, отчёт о поставке,
 * шапка приложения). Экран стоит вне шагов сборки, поэтому возврат идёт по
 * истории, а не по порядку шагов.
 */
export const useRequisitesBack = () => {
    const nav = useKonstructorNavigation();

    return { goBack: nav.back };
};
