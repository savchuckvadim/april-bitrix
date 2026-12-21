'use client';

import { ScreenBackButton, ScreenHeader } from '@/modules/shared';
import { useInvoiceIssueHeader } from '../hooks/use-invoice-issue-header';

/** Заголовок формы: что делает экран и «К счетам». */
export const InvoiceIssueHeader = () => {
    const header = useInvoiceIssueHeader();

    return (
        <ScreenHeader
            title="Выставить счёт"
            description={header.description}
            actions={<ScreenBackButton label="К счетам" disabled={header.isBackDisabled} onClick={header.back} />}
        />
    );
};
