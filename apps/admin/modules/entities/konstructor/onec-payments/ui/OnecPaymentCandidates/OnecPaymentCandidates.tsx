'use client';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import {
    OnecInvoiceStatusBadge,
    OnecInvoiceVersion,
} from '@/modules/entities/konstructor/onec-invoices';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import type { OnecCandidateView } from '../../lib/onec-payment-view.util';

export interface OnecPaymentCandidatesProps {
    /** Ссылки платежа на счета одной строкой каждая. */
    refs: readonly string[];
    candidates: readonly OnecCandidateView[];
    /** Пояснение вместо списка: отмена поступления или кандидатов нет. */
    note: string | null;
}

/**
 * Разбор спорной оплаты под её строкой: на какие номера сослалась 1С и какие
 * версии счетов подходят для привязки (номер, версия, состав, сумма, статус,
 * остаток).
 */
export const OnecPaymentCandidates = ({ refs, candidates, note }: OnecPaymentCandidatesProps) => (
    <div className="flex flex-col gap-2 rounded-md border border-dashed p-3">
        {refs.length > 0 && (
            <p className="text-xs text-muted-foreground">
                {TEXT.refsTitle} {refs.join('; ')}
            </p>
        )}
        {note ? (
            <p className="text-xs text-muted-foreground">{note}</p>
        ) : (
            <>
                <p className="text-xs font-medium">{TEXT.candidatesTitle}</p>
                <Table className="text-xs">
                    <TableHeader>
                        <TableRow>
                            <TableHead>{TEXT.colInvoice}</TableHead>
                            <TableHead>{TEXT.colDeal}</TableHead>
                            <TableHead>{TEXT.colComposition}</TableHead>
                            <TableHead className="text-right">{TEXT.colInvoiceSum}</TableHead>
                            <TableHead>{TEXT.colInvoiceStatus}</TableHead>
                            <TableHead className="text-right">{TEXT.colRemainder}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {candidates.map(candidate => (
                            <TableRow key={candidate.id}>
                                <TableCell>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="font-medium">{candidate.number}</span>
                                        <OnecInvoiceVersion
                                            label={candidate.version}
                                            superseded={candidate.superseded}
                                        />
                                    </span>
                                </TableCell>
                                <TableCell className="tabular-nums">{candidate.dealId}</TableCell>
                                <TableCell className="whitespace-normal">{candidate.composition}</TableCell>
                                <TableCell className="text-right tabular-nums">{candidate.sum}</TableCell>
                                <TableCell>
                                    <OnecInvoiceStatusBadge status={candidate.status} />
                                </TableCell>
                                <TableCell className="text-right tabular-nums">{candidate.remainder}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </>
        )}
    </div>
);
