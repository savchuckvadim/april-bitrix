'use client';

import { useAppSelector } from '@/modules/app';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/** Заголовок формы: «К счетам» (недоступна, пока счёт выставляется) и нужен ли выбор региона. */
export const useInvoiceIssueHeader = () => {
    const nav = useKonstructorNavigation();
    const issue = useInvoiceIssueContext();
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);

    return {
        // у сборки регион уже выбран на шаге «Параметры»; счёт без сборки начинается с него
        needsRegion: !issue.hadBuild || !regionCode,
        isBackDisabled: issue.isSubmitting,
        back: () => nav.to(ROUTE_KONSTRUCTOR.INVOICES),
    };
};
