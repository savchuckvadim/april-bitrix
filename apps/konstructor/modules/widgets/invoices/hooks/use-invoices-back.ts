'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectMainRow } from '@/modules/entities/row-set';
import { invoicesBack, useKonstructorNavigation, useReturnPoint } from '@/modules/shared/lib/routing';

/**
 * «Назад» вкладки «Счета»: открыта с шага идущего экспресс-счёта — на этот шаг
 * (флаг экспресса не снимается); со сборкой — к шагу, откуда пришли (или к
 * «Ценам»); без неё — на старт.
 */
export const useInvoicesBack = () => {
    const nav = useKonstructorNavigation();
    const from = useReturnPoint();
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const isExpressActive = useAppSelector(state => state.app.expressInvoice);
    const target = invoicesBack({ from, hasMainRow, isExpressActive });

    return { label: target.label, go: () => nav.to(target.route) };
};
