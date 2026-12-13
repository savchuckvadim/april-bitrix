'use client';

import { TableCell, TableRow } from '@workspace/ui/components/table';
import { CrmRefLinks } from '../../digest-section';
import type { DrillTaskView } from '../lib/drill-tasks.util';

interface DrillTaskRowProps {
    item: DrillTaskView;
    domain: string;
}

/** Задача: название ссылкой (новая вкладка) · сроки · создана · закрыта · клиент. */
export const DrillTaskRow = ({ item, domain }: DrillTaskRowProps) => (
    <TableRow className="align-top text-xs">
        <TableCell className="min-w-56 max-w-md">
            <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium hover:text-primary"
            >
                {item.title}
            </a>
        </TableCell>
        <TableCell className="whitespace-nowrap tabular-nums">{item.deadlineNow}</TableCell>
        <TableCell className="whitespace-nowrap tabular-nums">{item.deadlineAtStart}</TableCell>
        <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
            {item.createdAt}
        </TableCell>
        <TableCell className="whitespace-nowrap tabular-nums">{item.closedAt}</TableCell>
        <TableCell>
            <CrmRefLinks domain={domain} links={item.crm} />
        </TableCell>
    </TableRow>
);
