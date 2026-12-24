'use client';

import { ScreenBackButton, ScreenHeader } from '@/modules/shared';
import { useInvoiceIssueHeader } from '../hooks/use-invoice-issue-header';
import { InvoiceIssueRegionField } from './InvoiceIssueRegionField';

/** Заголовок формы: регион, если сборки ещё нет, и «К счетам». */
export const InvoiceIssueHeader = () => {
    const header = useInvoiceIssueHeader();

    return (
        <ScreenHeader
            title="Выставить счёт"
            actions={
                <>
                    {header.needsRegion ? <InvoiceIssueRegionField /> : null}
                    <ScreenBackButton label="К счетам" disabled={header.isBackDisabled} onClick={header.back} />
                </>
            }
        />
    );
};
