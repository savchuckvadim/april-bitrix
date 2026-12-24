'use client';

import { Receipt } from 'lucide-react';
import { ActionTile } from '@workspace/april-ui/actions';
import { useInvoiceIssueButton } from '../hooks/use-invoice-issue-button';

/** Плитка «Счёт» на экране документов: такая же, как у КП, договора и отчёта. */
export const InvoiceIssueTile = () => {
    const button = useInvoiceIssueButton();
    if (!button.isVisible) return null;

    return (
        <ActionTile
            icon={Receipt}
            tone="complect"
            title="Счёт"
            description="Счёт по собранному комплекту в PDF или Word."
            onClick={button.open}
        />
    );
};
