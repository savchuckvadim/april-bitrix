'use client';

import { ExternalLink } from 'lucide-react';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import { ONEC_INVOICES_TEXT as TEXT } from '../../consts/onec-invoices.consts';
import type { OnecInvoiceRowView } from '../../lib/onec-invoice-view.util';
import { OnecInvoiceStatusBadge } from '../OnecInvoiceStatusBadge';
import { OnecInvoiceVersion } from '../OnecInvoiceVersion';

export interface OnecInvoiceRowProps {
    row: OnecInvoiceRowView;
}

/** Версия счёта строкой таблицы; заменённая версия приглушена. */
export const OnecInvoiceRow = ({ row }: OnecInvoiceRowProps) => (
    <TableRow className={cn(row.superseded && 'text-muted-foreground')}>
        <TableCell className="font-medium">{row.number}</TableCell>
        <TableCell>
            <OnecInvoiceVersion label={row.version} superseded={row.superseded} />
        </TableCell>
        <TableCell className="tabular-nums">{row.issuedAt}</TableCell>
        <TableCell className="text-xs">{row.set}</TableCell>
        <TableCell className="whitespace-normal">{row.complect}</TableCell>
        <TableCell className="whitespace-normal">{row.supply}</TableCell>
        <TableCell className="text-right tabular-nums">{row.sum}</TableCell>
        <TableCell>
            <OnecInvoiceStatusBadge status={row.status} />
        </TableCell>
        <TableCell className="text-right tabular-nums">{row.paidSum}</TableCell>
        <TableCell className="tabular-nums">{row.paidAt}</TableCell>
        <TableCell className="tabular-nums">{row.clientInn}</TableCell>
        <TableCell className="whitespace-normal">
            {row.provider}
            {row.providerInn && (
                <span className="block text-xs text-muted-foreground">ИНН {row.providerInn}</span>
            )}
        </TableCell>
        <TableCell>
            {row.fileUrl ? (
                <a
                    href={row.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
                >
                    {TEXT.openFile}
                    <ExternalLink className="size-3" />
                </a>
            ) : (
                '—'
            )}
        </TableCell>
    </TableRow>
);
