'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { Button } from '@workspace/ui/components/button';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import type { OnecPaymentRowView } from '../../lib/onec-payment-view.util';
import { OnecPaymentAllocations } from '../OnecPaymentAllocations';
import { OnecPaymentCandidates } from '../OnecPaymentCandidates';

export interface OnecPaymentRowProps {
    row: OnecPaymentRowView;
    /** Сколько колонок в таблице: блок кандидатов растягивается на все. */
    columns: number;
    /** По этой операции идёт отвязка — кнопка ждёт ответа. */
    releasing: boolean;
    onResolve: (operationId: string) => void;
    onRelease: (operationId: string) => void;
}

/**
 * Операция оплаты строкой таблицы. У спорной операции под строкой — разбор:
 * ссылки 1С и кандидаты для привязки.
 */
export const OnecPaymentRow = ({ row, columns, releasing, onResolve, onRelease }: OnecPaymentRowProps) => (
    <>
        <TableRow className="align-top">
            <TableCell className="tabular-nums">{row.receivedAt}</TableCell>
            <TableCell>
                <ToneBadge tone={row.status.tone} variant="soft" size="sm" title={row.status.hint}>
                    {row.status.label}
                </ToneBadge>
            </TableCell>
            <TableCell>
                <span className="block font-medium">{row.paymentNumber}</span>
                <span className="block text-xs tabular-nums text-muted-foreground">{row.paymentDate}</span>
            </TableCell>
            <TableCell className="tabular-nums">
                <span className="block">{row.inn}</span>
                {row.orgInn && <span className="block text-xs text-muted-foreground">{row.orgInn}</span>}
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">{row.sum}</TableCell>
            <TableCell className="min-w-56 max-w-80 whitespace-normal text-xs">{row.purpose}</TableCell>
            <TableCell className="whitespace-normal">
                <ToneBadge tone={row.state.tone} variant="soft" size="sm" title={row.state.hint}>
                    {row.state.label}
                </ToneBadge>
                {row.matchType && (
                    <span className="mt-1 block text-xs text-muted-foreground">{row.matchType}</span>
                )}
                {row.error && <span className="mt-1 block max-w-64 text-xs text-destructive">{row.error}</span>}
            </TableCell>
            <TableCell className="whitespace-normal">
                <OnecPaymentAllocations allocations={row.allocations} />
            </TableCell>
            <TableCell className="text-right">
                {row.showCandidates && (
                    <Button type="button" size="sm" disabled={!row.canResolve} onClick={() => onResolve(row.id)}>
                        {TEXT.resolve}
                    </Button>
                )}
                {row.canRelease && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-destructive"
                        disabled={releasing}
                        onClick={() => onRelease(row.id)}
                    >
                        {TEXT.release}
                    </Button>
                )}
            </TableCell>
        </TableRow>
        {row.showCandidates && (
            <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns} className="whitespace-normal pt-0">
                    <OnecPaymentCandidates refs={row.refs} candidates={row.candidates} note={row.candidatesNote} />
                </TableCell>
            </TableRow>
        )}
    </>
);
