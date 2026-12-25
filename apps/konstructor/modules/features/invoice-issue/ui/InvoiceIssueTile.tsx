'use client';

import { Receipt } from 'lucide-react';
import { ActionTile } from '@workspace/april-ui/actions';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { useInvoiceIssueButton } from '../hooks/use-invoice-issue-button';

/** Плитка «Счёт» на экране документов: такая же, как у КП, договора и отчёта; форма вернёт к документам. */
export const InvoiceIssueTile = () => {
    const button = useInvoiceIssueButton(ROUTE_KONSTRUCTOR.DOCUMENT);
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
