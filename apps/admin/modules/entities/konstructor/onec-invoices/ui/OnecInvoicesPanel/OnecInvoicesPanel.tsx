'use client';

import { ListPager } from '@/modules/shared/ui/list-pager';
import { ONEC_INVOICES_TEXT as TEXT } from '../../consts/onec-invoices.consts';
import { useOnecInvoicesPanel } from '../../lib/hooks';
import { OnecInvoiceDealCard } from '../OnecInvoiceDealCard';
import { OnecInvoicesFilter } from '../OnecInvoicesFilter';

export interface OnecInvoicesPanelProps {
    portalId: number;
}

/**
 * Раздел «Счета 1С»: журнал выданных счетов портала по сделкам. Страницы и
 * фильтры считает сервер; у каждой сделки — итоги и все версии её счетов.
 */
export const OnecInvoicesPanel = ({ portalId }: OnecInvoicesPanelProps) => {
    const panel = useOnecInvoicesPanel(portalId);

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <header className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold">{TEXT.title}</h1>
                <p className="max-w-3xl text-sm text-muted-foreground">{TEXT.subtitle}</p>
            </header>

            <OnecInvoicesFilter
                filter={panel.filter}
                onChange={panel.changeFilter}
                onReset={panel.resetFilter}
                canReset={panel.canReset}
            />

            {panel.loadError && <p className="text-sm text-destructive">{panel.loadError}</p>}

            {panel.pager && (
                <ListPager
                    page={panel.pager.page}
                    pageSize={panel.pager.pageSize}
                    total={panel.pager.total}
                    loading={panel.isFetching}
                    onChange={panel.setPage}
                />
            )}

            {panel.isLoading && <p className="text-sm text-muted-foreground">{TEXT.loading}</p>}
            {panel.isEmpty && <p className="text-sm text-muted-foreground">{TEXT.empty}</p>}
            {panel.deals.map(deal => (
                <OnecInvoiceDealCard key={deal.dealId} deal={deal} />
            ))}
        </div>
    );
};
