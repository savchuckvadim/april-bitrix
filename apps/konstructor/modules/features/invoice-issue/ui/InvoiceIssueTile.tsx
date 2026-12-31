'use client';

import { Receipt } from 'lucide-react';
import { ActionTile } from '@workspace/april-ui/actions';
import { CurrentPeriodDialog } from '@/modules/features/service-period';
import { useInvoiceIssueTile } from '../hooks/use-invoice-issue-tile';

/** Плитка «Счёт» на экране документов: такая же, как у КП, договора и отчёта; форма вернёт к документам. */
export const InvoiceIssueTile = () => {
    const tile = useInvoiceIssueTile();
    if (!tile.isVisible) return null;

    return (
        <>
            <ActionTile
                icon={Receipt}
                tone="complect"
                title="Счёт"
                description="Счёт по собранному комплекту в PDF или Word."
                disabled={tile.isClosed}
                onClick={tile.open}
            />
            <CurrentPeriodDialog dialog={tile.periodDialog} />
        </>
    );
};
