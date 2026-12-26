'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { STALE_INVOICE_LABEL } from '@/modules/entities/deal-invoice';
import type { InvoiceFreshness } from '@/modules/entities/deal-invoice/lib/is-invoice-current.util';

export interface InvoiceFreshnessBadgeProps {
    freshness: InvoiceFreshness;
}

/** Метка актуальности: сравнить не с чем — метки нет. */
export const InvoiceFreshnessBadge = ({ freshness }: InvoiceFreshnessBadgeProps) => {
    if (freshness === 'unknown') return null;
    return freshness === 'current' ? (
        <ToneBadge
            tone="success"
            variant="soft"
            size="sm"
            title="Состав счёта совпадает с нынешним набором варианта"
        >
            Актуален
        </ToneBadge>
    ) : (
        <ToneBadge
            tone="warning"
            variant="soft"
            size="sm"
            title="Вариант менялся после выставления счёта: строки, суммы, поставка или договор уже другие"
        >
            {STALE_INVOICE_LABEL}
        </ToneBadge>
    );
};
