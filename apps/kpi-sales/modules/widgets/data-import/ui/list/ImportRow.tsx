'use client';

import { ToneBadge } from '@workspace/april-ui';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { cn } from '@workspace/ui/lib/utils';
import {
    DATA_IMPORT_TEXT,
    dataImportStatusView,
    employeeName,
    formatImportCount,
    formatImportDateTime,
    type DataImportListItem,
} from '@/modules/entities/data-import';
import { listProgressText } from '../../lib/list-progress';
import { NoteText } from '../common/NoteText';
import { ImportRowActions } from './ImportRowActions';
import type { ImportsTableProps } from './ImportsTable';

interface ImportRowProps extends Omit<ImportsTableProps, 'items' | 'commandError'> {
    item: DataImportListItem;
    error: string | null;
}

const T = DATA_IMPORT_TEXT.list;

/** Строка загрузки: файл, кто, когда, состояние, ход и действия. */
export const ImportRow = ({ item, error, names, openId, ...actions }: ImportRowProps) => {
    const view = dataImportStatusView(item.status);
    const isOpen = item.importId === openId;
    return (
        <TableRow className={cn(isOpen && 'bg-accent/40')}>
            <TableCell className="max-w-56">
                <div className="truncate font-medium" title={item.fileName}>
                    {item.fileName}
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                    {formatImportCount(item.totals.companies)} {T.companiesShort}
                    {isOpen && ` · ${T.current}`}
                </div>
            </TableCell>
            <TableCell className="text-xs">{employeeName(names, item.createdByUserId)}</TableCell>
            <TableCell className="text-xs tabular-nums">{formatImportDateTime(item.createdAt)}</TableCell>
            <TableCell>
                <ToneBadge tone={view.tone} variant="soft">
                    {view.label}
                </ToneBadge>
                {item.error && <div className="mt-1 max-w-56 text-xs text-destructive">{item.error}</div>}
            </TableCell>
            <TableCell className="text-xs tabular-nums">{listProgressText(item)}</TableCell>
            <TableCell>
                <ImportRowActions item={item} isOpen={isOpen} {...actions} />
                {error && <NoteText kind="error" className="mt-1 justify-end">{error}</NoteText>}
            </TableCell>
        </TableRow>
    );
};
