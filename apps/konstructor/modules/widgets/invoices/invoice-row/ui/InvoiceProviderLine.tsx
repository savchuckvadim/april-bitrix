'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import type { InvoiceTaxLabel } from '../../lib/invoice-provider.util';

export interface InvoiceProviderLineProps {
    providerName: string | null;
    taxLabel: InvoiceTaxLabel | null;
}

/**
 * На какого поставщика выставлен счёт и с налогом ли он. Длинное название —
 * многоточием, полное — в подсказке. Показать нечего — ничего.
 */
export const InvoiceProviderLine = ({ providerName, taxLabel }: InvoiceProviderLineProps) => {
    if (!providerName && !taxLabel) return null;
    return (
        <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {providerName ? (
                <span className="min-w-0 truncate" title={`Поставщик: ${providerName}`}>
                    {providerName}
                </span>
            ) : null}
            {taxLabel ? (
                <ToneBadge tone="muted" variant="soft" size="sm">
                    {taxLabel}
                </ToneBadge>
            ) : null}
        </span>
    );
};
