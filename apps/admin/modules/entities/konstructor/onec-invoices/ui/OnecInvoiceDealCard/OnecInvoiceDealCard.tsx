'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { ONEC_INVOICES_TEXT as TEXT } from '../../consts/onec-invoices.consts';
import type { OnecInvoiceDealView } from '../../lib/onec-invoice-view.util';
import { OnecInvoiceTable } from '../OnecInvoiceTable';

export interface OnecInvoiceDealCardProps {
    deal: OnecInvoiceDealView;
}

/** Сделка журнала: клиент и итоги в шапке, ниже все версии её счетов. */
export const OnecInvoiceDealCard = ({ deal }: OnecInvoiceDealCardProps) => (
    <SectionCard
        title={deal.title}
        description={deal.clientLine}
        density="compact"
        wrapActions
        actions={
            <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <div>
                    <dt className="text-muted-foreground">{TEXT.dealSum}</dt>
                    <dd className="font-medium tabular-nums">{deal.sum}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">{TEXT.dealPaidSum}</dt>
                    <dd className="font-medium tabular-nums">{deal.paidSum}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">{TEXT.dealLastIssued}</dt>
                    <dd className="font-medium tabular-nums">{deal.lastIssuedAt}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">{TEXT.dealCounts}</dt>
                    <dd className="font-medium tabular-nums">{deal.counts}</dd>
                </div>
            </dl>
        }
    >
        <OnecInvoiceTable rows={deal.rows} />
    </SectionCard>
);
