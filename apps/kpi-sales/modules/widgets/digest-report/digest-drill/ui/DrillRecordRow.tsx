'use client';

import Link from 'next/link';
import { HintTooltip, ToneBadge } from '@workspace/april-ui';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { CrmRefLinks } from '../../digest-section';
import type { DrillRecordView } from '../lib/drill-records.util';

interface DrillRecordRowProps {
    item: DrillRecordView;
    domain: string;
}

/** Запись KPI: время · тип · действие · на когда · название и комментарий · клиент. */
export const DrillRecordRow = ({ item, domain }: DrillRecordRowProps) => (
    <TableRow className="align-top text-xs">
        <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
            {item.time}
        </TableCell>
        <TableCell>
            <ToneBadge tone="muted" variant="outline" size="sm">
                {item.type}
            </ToneBadge>
        </TableCell>
        <TableCell>
            <span>{item.action}</span>
            {item.reason && (
                <span className="block text-muted-foreground">причина: {item.reason}</span>
            )}
        </TableCell>
        <TableCell className="whitespace-nowrap tabular-nums">{item.planDate}</TableCell>
        <TableCell className="min-w-56 max-w-md">
            {item.href ? (
                <Link href={item.href} target="_blank" className="font-medium hover:text-primary">
                    {item.title}
                </Link>
            ) : (
                <span className="font-medium">{item.title}</span>
            )}
            {item.comment && (
                <HintTooltip lines={[item.comment]}>
                    <p className="line-clamp-2 cursor-help text-muted-foreground">{item.comment}</p>
                </HintTooltip>
            )}
        </TableCell>
        <TableCell>
            <CrmRefLinks domain={domain} links={item.crm} />
        </TableCell>
    </TableRow>
);
