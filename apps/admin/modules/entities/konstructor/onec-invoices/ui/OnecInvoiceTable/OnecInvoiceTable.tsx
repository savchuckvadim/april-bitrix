'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { ONEC_INVOICES_TEXT as TEXT } from '../../consts/onec-invoices.consts';
import type { OnecInvoiceRowView } from '../../lib/onec-invoice-view.util';
import { OnecInvoiceRow } from '../OnecInvoiceRow';

export interface OnecInvoiceTableProps {
    rows: readonly OnecInvoiceRowView[];
}

/** Счета одной сделки: версии одного номера идут подряд, новая сверху. */
export const OnecInvoiceTable = ({ rows }: OnecInvoiceTableProps) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>{TEXT.colNumber}</TableHead>
                <TableHead>{TEXT.colVersion}</TableHead>
                <TableHead>{TEXT.colIssued}</TableHead>
                <TableHead>{TEXT.colSet}</TableHead>
                <TableHead>{TEXT.colComplect}</TableHead>
                <TableHead>{TEXT.colSupply}</TableHead>
                <TableHead className="text-right">{TEXT.colSum}</TableHead>
                <TableHead>{TEXT.colStatus}</TableHead>
                <TableHead className="text-right">{TEXT.colPaidSum}</TableHead>
                <TableHead>{TEXT.colPaidAt}</TableHead>
                <TableHead>{TEXT.colClientInn}</TableHead>
                <TableHead>{TEXT.colProvider}</TableHead>
                <TableHead>{TEXT.colFile}</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {rows.map(row => (
                <OnecInvoiceRow key={row.id} row={row} />
            ))}
        </TableBody>
    </Table>
);
