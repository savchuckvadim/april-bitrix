'use client';

import { OnecInvoiceStatusBadge } from '@/modules/entities/konstructor/onec-invoices';
import type { OnecAllocationView } from '../../lib/onec-payment-view.util';

export interface OnecPaymentAllocationsProps {
    allocations: readonly OnecAllocationView[];
}

/**
 * Активные доли операции: на какую версию счёта сколько легло и статус счёта
 * после всех оплат. Долей нет — прочерк.
 */
export const OnecPaymentAllocations = ({ allocations }: OnecPaymentAllocationsProps) =>
    allocations.length === 0 ? (
        <span className="text-muted-foreground">—</span>
    ) : (
        <ul className="flex flex-col gap-1">
            {allocations.map(allocation => (
                <li key={allocation.id} className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-medium">{allocation.invoice}</span>
                    <span className="tabular-nums text-muted-foreground">{allocation.amount}</span>
                    <OnecInvoiceStatusBadge status={allocation.status} />
                </li>
            ))}
        </ul>
    );
