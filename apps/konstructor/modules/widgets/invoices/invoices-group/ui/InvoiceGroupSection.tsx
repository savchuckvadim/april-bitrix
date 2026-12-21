'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import type { DealInvoice } from '@/modules/entities/deal-invoice';
import type { InvoiceGroupModel } from '../../lib/invoice-row-model.util';
import { InvoiceRow } from '../../invoice-row';

export interface InvoiceGroupSectionProps {
    group: InvoiceGroupModel;
    busyIds: ReadonlySet<string>;
    canAct: boolean;
    disabledHint: string | null;
    onCancel: (invoice: DealInvoice) => void;
    onRestore: (invoice: DealInvoice) => void;
    onRemove: (invoice: DealInvoice) => void;
    onPayLink: (invoice: DealInvoice) => void;
}

/** Группа счетов одного варианта: заголовок с пометкой «текущий» и список строк. */
export const InvoiceGroupSection = ({
    group,
    busyIds,
    canAct,
    disabledHint,
    onCancel,
    onRestore,
    onRemove,
    onPayLink,
}: InvoiceGroupSectionProps) => (
    <section className="flex flex-col gap-2">
        {group.title ? (
            <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-foreground">{group.title}</h2>
                {group.isCurrent ? (
                    <ToneBadge tone="primary" variant="soft" size="sm">
                        текущий
                    </ToneBadge>
                ) : null}
            </div>
        ) : null}
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {group.rows.map(model => (
                <InvoiceRow
                    key={model.invoice.id}
                    model={model}
                    busy={busyIds.has(model.invoice.id)}
                    canAct={canAct}
                    disabledHint={disabledHint}
                    onCancel={onCancel}
                    onRestore={onRestore}
                    onRemove={onRemove}
                    onPayLink={onPayLink}
                />
            ))}
        </ul>
    </section>
);
