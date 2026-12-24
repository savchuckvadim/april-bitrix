'use client';

import { useEffect, useState } from 'react';
import { useAppSelector } from '@/modules/app';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/** Заголовок формы: «К счетам» (недоступна, пока счёт выставляется) и нужен ли выбор региона. */
export const useInvoiceIssueHeader = () => {
    const nav = useKonstructorNavigation();
    const issue = useInvoiceIssueContext();
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);

    // у сборки регион уже выбран на шаге «Параметры»; счёт без сборки начинается с него
    const hasNoRegion = issue.isReady && (!issue.hadBuild || !regionCode);
    // выдача упала после записи сборки: поле остаётся, иначе регион в форме уже не поправить
    const [isRegionShown, setIsRegionShown] = useState(false);
    useEffect(() => {
        if (hasNoRegion) setIsRegionShown(true);
    }, [hasNoRegion]);

    return {
        needsRegion: hasNoRegion || isRegionShown,
        isBackDisabled: issue.isSubmitting,
        back: () => nav.to(ROUTE_KONSTRUCTOR.INVOICES),
    };
};
