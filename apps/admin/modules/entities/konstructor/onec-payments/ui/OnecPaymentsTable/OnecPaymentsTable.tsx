'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import type { OnecPaymentRowView } from '../../lib/onec-payment-view.util';
import { OnecPaymentRow } from '../OnecPaymentRow';

/** Колонок в таблице, считая колонку кнопок. */
const COLUMNS = 9;

export interface OnecPaymentsTableProps {
    rows: readonly OnecPaymentRowView[];
    /** Операция, по которой идёт отвязка. */
    releasingId: string | null;
    onResolve: (operationId: string) => void;
    onRelease: (operationId: string) => void;
}

/** Операции оплат портала, свежие первыми. */
export const OnecPaymentsTable = ({ rows, releasingId, onResolve, onRelease }: OnecPaymentsTableProps) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>{TEXT.colReceived}</TableHead>
                <TableHead>{TEXT.colStatus}</TableHead>
                <TableHead>{TEXT.colPayment}</TableHead>
                <TableHead>{TEXT.colInn}</TableHead>
                <TableHead className="text-right">{TEXT.colSum}</TableHead>
                <TableHead>{TEXT.colPurpose}</TableHead>
                <TableHead>{TEXT.colState}</TableHead>
                <TableHead>{TEXT.colAllocations}</TableHead>
                <TableHead />
            </TableRow>
        </TableHeader>
        <TableBody>
            {rows.map(row => (
                <OnecPaymentRow
                    key={row.id}
                    row={row}
                    columns={COLUMNS}
                    releasing={releasingId === row.id}
                    onResolve={onResolve}
                    onRelease={onRelease}
                />
            ))}
        </TableBody>
    </Table>
);
