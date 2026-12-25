'use client';

import { isStepReturnPoint, ROUTE_KONSTRUCTOR, useReturnPoint } from '@/modules/shared/lib/routing';
import { useInvoiceIssueButton } from './use-invoice-issue-button';

/**
 * «Выставить счёт» во вкладке «Счета»: форма вернёт во вкладку, а вкладка — на
 * шаг, с которого её открыли (`?from=invoices&back=<шаг>`, в том числе шаг
 * экспресс-счёта). Только во вкладке: она грузится через next/dynamic, адрес
 * читается без Suspense.
 */
export const useJournalIssueButton = () => {
    const journalFrom = useReturnPoint();
    return useInvoiceIssueButton(ROUTE_KONSTRUCTOR.INVOICES, isStepReturnPoint(journalFrom) ? journalFrom : null);
};
