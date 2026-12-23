'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { cn } from '@workspace/ui/lib/utils';
import type { DealInvoice } from '@/modules/entities/deal-invoice';
import type { InvoiceRowModel } from '../../lib/invoice-row-model.util';
import { InvoiceActions } from './InvoiceActions';
import { InvoiceFreshnessBadge } from './InvoiceFreshnessBadge';
import { InvoiceProviderLine } from './InvoiceProviderLine';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';

export interface InvoiceRowProps {
    model: InvoiceRowModel;
    busy: boolean;
    canAct: boolean;
    disabledHint: string | null;
    onCancel: (invoice: DealInvoice) => void;
    onRestore: (invoice: DealInvoice) => void;
    onRemove: (invoice: DealInvoice) => void;
    onPayLink: (invoice: DealInvoice) => void;
}

/** Строка счёта: номер и версия, дата, набор, поставщик и налог, комплект, сумма, статус, актуальность, действия. */
export const InvoiceRow = ({
    model,
    busy,
    canAct,
    disabledHint,
    onCancel,
    onRestore,
    onRemove,
    onPayLink,
}: InvoiceRowProps) => (
    <li
        className={cn(
            'grid grid-cols-1 items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_auto_auto_auto]',
            model.isSuperseded && 'opacity-60',
        )}
    >
        <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-foreground">Счёт {model.number}</span>
                {model.versionLabel ? (
                    <span className="text-xs text-muted-foreground">{model.versionLabel}</span>
                ) : null}
                {model.isSuperseded ? (
                    <ToneBadge
                        tone="muted"
                        variant="soft"
                        size="sm"
                        title="Под этим номером выставлена версия новее"
                    >
                        Заменён
                    </ToneBadge>
                ) : null}
            </div>
            <span className="text-xs text-muted-foreground">
                {[model.issuedText, model.setLabel].filter(Boolean).join(' · ')}
            </span>
            <InvoiceProviderLine providerName={model.providerName} taxLabel={model.taxLabel} />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-1">
            <span className="truncate text-sm text-foreground" title={model.complectText}>
                {model.complectText || 'Комплект не указан'}
            </span>
            <InvoiceFreshnessBadge freshness={model.freshness} />
            {model.payLink.note ? <span className="text-xs text-warning">{model.payLink.note}</span> : null}
        </div>
        <span className="text-sm font-medium tabular-nums text-foreground md:text-right">
            {model.sumText}
        </span>
        <InvoiceStatusBadge status={model.status} />
        <InvoiceActions
            invoice={model.invoice}
            fileUrl={model.fileUrl}
            payLink={model.payLink}
            busy={busy}
            canAct={canAct}
            disabledHint={disabledHint}
            onCancel={onCancel}
            onRestore={onRestore}
            onRemove={onRemove}
            onPayLink={onPayLink}
        />
    </li>
);
