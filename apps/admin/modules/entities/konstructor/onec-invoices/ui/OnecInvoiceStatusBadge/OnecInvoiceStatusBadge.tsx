'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { ONEC_INVOICE_STATUS_VIEW } from '../../lib/onec-invoice-labels';
import type { OnecInvoiceStatus } from '../../model';

export interface OnecInvoiceStatusBadgeProps {
    status: OnecInvoiceStatus;
}

/** Статус счёта журнала: не оплачен, частично, оплачен, отменён. */
export const OnecInvoiceStatusBadge = ({ status }: OnecInvoiceStatusBadgeProps) => {
    const view = ONEC_INVOICE_STATUS_VIEW[status];
    return (
        <ToneBadge tone={view?.tone ?? 'neutral'} variant="soft" size="sm">
            {view?.label ?? status}
        </ToneBadge>
    );
};
