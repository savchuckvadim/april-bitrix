'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import type { InvoiceStatusView } from '@/modules/entities/deal-invoice';

export interface InvoiceStatusBadgeProps {
    status: InvoiceStatusView;
}

/** Статус счёта: бейдж и пояснение («X из Y» или дата оплаты). */
export const InvoiceStatusBadge = ({ status }: InvoiceStatusBadgeProps) => (
    <div className="flex flex-col items-start gap-0.5">
        <ToneBadge tone={status.tone} variant="soft">
            {status.label}
        </ToneBadge>
        {status.detail ? (
            <span className="text-xs text-muted-foreground">{status.detail}</span>
        ) : null}
    </div>
);
