'use client';

import type { InvoicesSummary as InvoicesSummaryData } from '@/modules/entities/deal-invoice';
import { formatRub } from '@/modules/shared/lib/money';
import { pluralRu } from '@/modules/shared/lib/plural';

export interface InvoicesSummaryProps {
    summary: InvoicesSummaryData;
}

/** Итог по сделке: сколько счетов, сколько ждёт оплаты и сколько оплачено. */
export const InvoicesSummary = ({ summary }: InvoicesSummaryProps) => (
    <dl className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card px-4 py-3 sm:grid-cols-3">
        <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Всего</dt>
            <dd className="text-base font-semibold text-foreground">
                {summary.total} {pluralRu(summary.total, ['счёт', 'счёта', 'счетов'])}
                {summary.cancelledCount > 0 ? (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                        аннулировано: {summary.cancelledCount}
                    </span>
                ) : null}
            </dd>
        </div>
        <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">
                Ожидают оплаты ({summary.pendingCount})
            </dt>
            <dd className="text-base font-semibold tabular-nums text-foreground">
                {formatRub(summary.pendingSum)}
            </dd>
        </div>
        <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Оплачено</dt>
            <dd className="text-base font-semibold tabular-nums text-foreground">
                {formatRub(summary.paidSum)}
            </dd>
        </div>
    </dl>
);
