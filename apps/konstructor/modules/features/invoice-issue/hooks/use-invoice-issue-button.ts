'use client';

import { useAppSelector } from '@/modules/app';
import { selectInvoicesEnabled } from '@/modules/entities/app-settings';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';

/** Кнопка «Выставить счёт»: видна при настройке портала и открытой сделке, ведёт на форму. */
export const useInvoiceIssueButton = () => {
    const nav = useKonstructorNavigation();
    const enabled = useAppSelector(selectInvoicesEnabled);
    const hasDeal = useAppSelector(state => state.app.dealId !== null);

    return { isVisible: enabled && hasDeal, open: () => nav.to(ROUTE_KONSTRUCTOR.INVOICE_ISSUE) };
};
