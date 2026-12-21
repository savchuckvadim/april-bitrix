'use client';

import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/** Заголовок формы: описание по сценарию и «К счетам» (недоступна, пока счёт выставляется). */
export const useInvoiceIssueHeader = () => {
    const nav = useKonstructorNavigation();
    const issue = useInvoiceIssueContext();

    return {
        description: issue.hadBuild
            ? 'Счёт по наборам открытого варианта. Правки строк в форме можно сохранить новым вариантом.'
            : 'Быстрый счёт: соберите строку, выберите поставщика и выставьте счёт сразу из сделки.',
        isBackDisabled: issue.isSubmitting,
        back: () => nav.to(ROUTE_KONSTRUCTOR.INVOICES),
    };
};
