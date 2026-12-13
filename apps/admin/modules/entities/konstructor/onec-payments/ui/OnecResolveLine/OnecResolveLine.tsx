'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import { Input } from '@workspace/ui/components/input';
import { cn } from '@workspace/ui/lib/utils';
import {
    OnecInvoiceStatusBadge,
    OnecInvoiceVersion,
} from '@/modules/entities/konstructor/onec-invoices';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import type { OnecResolveLineView } from '../../lib/onec-payment-view.util';

export interface OnecResolveLineProps {
    line: OnecResolveLineView;
    disabled: boolean;
    onToggle: (invoiceId: string) => void;
    onSumChange: (invoiceId: string, text: string) => void;
}

/** Кандидат в окне привязки: отметка, что за счёт, сколько осталось и сумма на него. */
export const OnecResolveLine = ({ line, disabled, onToggle, onSumChange }: OnecResolveLineProps) => (
    <li
        className={cn(
            'grid gap-3 rounded-md border p-3 sm:grid-cols-[auto_1fr_10rem] sm:items-center',
            line.checked && 'border-primary/40 bg-primary/5',
            !line.selectable && 'opacity-60',
        )}
    >
        <Checkbox
            id={`onec-resolve-${line.id}`}
            checked={line.checked}
            disabled={disabled || !line.selectable}
            onCheckedChange={() => onToggle(line.id)}
            aria-label={line.label}
        />
        <label htmlFor={`onec-resolve-${line.id}`} className="flex min-w-0 flex-col gap-1 text-sm">
            <span className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium">{line.number}</span>
                <OnecInvoiceVersion label={line.version} superseded={line.superseded} />
                <OnecInvoiceStatusBadge status={line.status} />
                <span className="text-xs text-muted-foreground">
                    {TEXT.colDeal} {line.dealId}
                </span>
            </span>
            <span className="text-xs text-muted-foreground">{line.composition}</span>
            <span className="text-xs tabular-nums text-muted-foreground">
                {line.selectable ? TEXT.remainderOf(line.remainder, line.sum) : TEXT.cancelledInvoice}
            </span>
        </label>
        <Input
            inputMode="decimal"
            value={line.sumText}
            disabled={disabled || !line.checked}
            aria-label={TEXT.shareLabel(line.label)}
            aria-invalid={line.invalid}
            onChange={event => onSumChange(line.id, event.target.value)}
            className="text-right tabular-nums"
        />
    </li>
);
